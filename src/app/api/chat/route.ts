import { NextResponse, type NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { assistantSystemPrompt, contextBlock, type ChatContext } from "@/server/assistant/prompt";
import { loadAnalysisContext, saveChatTurn } from "@/server/assistant/context";
import { checkQuota } from "@/server/billing/quota";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/hash";
import { readAnonId } from "@/lib/anon";
import { getSessionUser } from "@/lib/account/data";

export const maxDuration = 30;

const Message = z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) });
const Body = z.object({
  locale: z.enum(["fr", "en"]),
  analysisId: z.uuid().nullable().optional(),
  // Contexte envoyé par le navigateur quand l'analyse n'est pas enregistrée.
  // Il n'influence que la réponse faite à cette même personne.
  context: z
    .object({
      text: z.string().max(10_000),
      score: z.number().int().min(0).max(100).nullable(),
      level: z.enum(["low", "moderate", "high"]).nullable(),
      category: z.string().max(40).nullable(),
      signals: z.array(z.object({ code: z.string().max(60), source: z.string().max(20), evidence: z.string().max(300).nullable().optional() })).max(60),
      limitations: z.array(z.string().max(40)).max(20),
    })
    .optional(),
  messages: z.array(Message).min(1).max(20),
});

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "assistantUnavailable" }, { status: 503 });

  const ipKey = sha256(`ip:${clientIp(request.headers)}`).slice(0, 32);
  if (!(await rateLimit(`chat:burst:${ipKey}`, 10, 60)).ok) return NextResponse.json({ error: "rateLimited" }, { status: 429 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "badRequest" }, { status: 400 });
  const body = parsed.data;
  const last = body.messages.at(-1)!;
  if (last.role !== "user") return NextResponse.json({ error: "badRequest" }, { status: 400 });

  const user = await getSessionUser();
  const anonId = user ? null : await readAnonId();

  // Accès : offres avec assistant (Premium, Pro), ou essai défini par ASSISTANT_FREE_MESSAGES.
  const quota = await checkQuota({ userId: user?.id ?? null, anonKey: ipKey, kind: "chat_messages" });
  if (!quota.ok) return NextResponse.json({ error: quota.limit === 0 ? "assistantPremium" : "chatQuotaReached" }, { status: 402 });

  let ctx: ChatContext | null = null;
  let history = body.messages.slice(0, -1);
  if (body.analysisId) {
    const loaded = await loadAnalysisContext(body.analysisId, { userId: user?.id ?? null, anonId });
    if (loaded) {
      ctx = loaded.ctx;
      history = loaded.history.slice(-18);
    }
  }
  ctx ??= body.context ?? null;
  if (!ctx) return NextResponse.json({ error: "noContext" }, { status: 400 });

  const client = new Anthropic();
  const stream = client.messages.stream({
    model: process.env.VERIFIA_AI_MODEL || "claude-haiku-5-5",
    max_tokens: 900,
    output_config: { effort: "low" },
    system: [
      { type: "text", text: assistantSystemPrompt(body.locale) },
      { type: "text", text: contextBlock(ctx), cache_control: { type: "ephemeral" } },
    ],
    messages: [...history, last].map((m) => ({ role: m.role, content: m.content })),
  });

  const encoder = new TextEncoder();
  const analysisId = body.analysisId && ctx !== body.context ? body.analysisId : null;
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            answer += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal" && !answer) {
          const msg = body.locale === "fr" ? "Je ne peux pas répondre à cette demande." : "I can't help with that request.";
          answer = msg;
          controller.enqueue(encoder.encode(msg));
        }
        await quota.consume();
        if (analysisId) await saveChatTurn(analysisId, last.content, answer, { input: final.usage.input_tokens, output: final.usage.output_tokens });
      } catch {
        controller.enqueue(encoder.encode(body.locale === "fr" ? "\n\n[L'assistant n'a pas pu terminer sa réponse.]" : "\n\n[The assistant could not finish its answer.]"));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(readable, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
