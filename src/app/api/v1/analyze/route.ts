import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { runAnalysis } from "@/server/analysis/run";
import { persistAnalysis } from "@/server/analysis/persist";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/hash";
import { orgHasPro } from "@/lib/org/data";
import { validateText, validateUrl } from "@/lib/submission";

export const maxDuration = 30;

const Body = z
  .object({
    text: z.string().max(10_000).optional(),
    url: z.string().max(2048).optional(),
    locale: z.enum(["fr", "en"]).default("fr"),
    store: z.boolean().default(true),
  })
  .refine((b) => Boolean(b.text) !== Boolean(b.url), { message: "text_or_url" });

function error(code: string, status: number, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/**
 * API publique v1 (offre Pro). Authentification : en-tête
 * « Authorization: Bearer vf_live_... ». Documentation : /fr/developers.
 */
export async function POST(request: NextRequest) {
  const admin = createAdminClient();
  if (!admin) return error("unavailable", 503, "API not configured on this server.");

  const auth = request.headers.get("authorization") ?? "";
  const key = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!/^vf_live_[A-Za-z0-9_-]{20,64}$/.test(key)) return error("unauthorized", 401, "Missing or malformed API key.");

  const { data: apiKey } = await admin.from("api_keys").select("id, org_id, scopes, created_by, revoked_at").eq("key_hash", sha256(key)).maybeSingle();
  if (!apiKey || apiKey.revoked_at || !(apiKey.scopes as string[]).includes("analyze")) return error("unauthorized", 401, "Invalid or revoked API key.");
  if (!(await orgHasPro(apiKey.org_id as string))) return error("plan_required", 402, "An active Pro subscription is required.");

  const limit = await rateLimit(`api:${apiKey.id}`, 60, 60);
  if (!limit.ok) {
    return NextResponse.json({ error: { code: "rate_limited", message: "60 requests per minute." } }, { status: 429, headers: { "retry-after": String(limit.resetSeconds) } });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("bad_request", 400, "Send JSON with exactly one of \"text\" or \"url\".");
  const { text, url, locale, store } = parsed.data;
  const problem = text !== undefined ? validateText(text) : validateUrl(url!);
  if (problem) return error(problem, 400, "Invalid content.");

  const report = await runAnalysis({ locale, text: text?.trim(), url: url?.trim(), textOrigin: "typed" });
  await admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", apiKey.id);
  await admin.rpc("increment_usage", { p_subject: `org:${apiKey.org_id}`, p_kind: "analyses", p_user_id: null });

  let id: string | null = null;
  if (store && apiKey.created_by) {
    id = await persistAnalysis({
      report,
      userId: apiKey.created_by as string,
      orgId: apiKey.org_id as string,
      anonId: null,
      inputType: text !== undefined ? "text" : "url",
      locale,
      text: text?.trim(),
      url: url?.trim(),
      keepInput: true,
    });
  }

  return NextResponse.json(
    {
      id,
      status: report.status,
      score: report.score,
      risk_level: report.level,
      confidence: report.confidence,
      category: report.category,
      signals: {
        suspicious: report.suspicious.map(({ code, source, weight, evidence }) => ({ code, source, weight, evidence: evidence ?? null })),
        reassuring: report.reassuring.map(({ code, source, weight, evidence }) => ({ code, source, weight, evidence: evidence ?? null })),
      },
      checks: report.checks.map(({ code, status, facts }) => ({ code, status, facts: facts ?? {} })),
      limitations: report.limitations,
      recommendations: report.recommendations,
      ai_summary: report.aiSummary,
      engine_version: report.engineVersion,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
