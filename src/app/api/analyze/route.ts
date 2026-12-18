import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { runAnalysis } from "@/server/analysis/run";
import { persistAnalysis } from "@/server/analysis/persist";
import { FileReadError, readUpload } from "@/server/analysis/files";
import { checkQuota } from "@/server/billing/quota";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/hash";
import { getOrCreateAnonId } from "@/lib/anon";
import { getSessionUser } from "@/lib/account/data";
import { validateText, validateUrl } from "@/lib/submission";

export const maxDuration = 30;

const Fields = z.object({
  mode: z.enum(["text", "url", "file"]),
  locale: z.enum(["fr", "en"]).default("fr"),
  text: z.string().max(10_000).optional(),
  url: z.string().max(2048).optional(),
});

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  // 1. Limite de débit, avant tout travail coûteux.
  const ipKey = sha256(`ip:${clientIp(request.headers)}`).slice(0, 32);
  const burst = await rateLimit(`analyze:burst:${ipKey}`, 6, 60);
  if (!burst.ok) return fail("rateLimited", 429);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("badRequest");
  }
  const parsed = Fields.safeParse({
    mode: form.get("mode"),
    locale: form.get("locale") ?? undefined,
    text: (form.get("text") as string | null) ?? undefined,
    url: (form.get("url") as string | null) ?? undefined,
  });
  if (!parsed.success) return fail("badRequest");
  const { mode, locale } = parsed.data;

  const user = await getSessionUser();
  const anonId = user ? null : await getOrCreateAnonId();
  const quotaReached = (limit: number | null) => NextResponse.json({ error: "quotaReached", limit }, { status: 429 });

  // 2. Validation du contenu côté serveur, puis quota du jour (gratuit, Premium ou Pro).
  //    Une saisie invalide ne consomme pas de quota ; un fichier est compté avant sa lecture,
  //    car la lecture d'image a un coût.
  let text: string | undefined;
  let url: string | undefined;
  let textOrigin: "typed" | "pdf" | "image" = "typed";
  let inputType: "text" | "url" | "image" | "pdf" = "text";
  let file: { bytes: Uint8Array; mime: string } | undefined;
  let extraUsage = { inputTokens: 0, outputTokens: 0 };

  if (mode === "text") {
    const problem = validateText(parsed.data.text ?? "");
    if (problem) return fail(problem);
    text = parsed.data.text!.trim();
  } else if (mode === "url") {
    const problem = validateUrl(parsed.data.url ?? "");
    if (problem) return fail(problem);
    url = parsed.data.url!.trim();
    inputType = "url";
  }
  const quota = await checkQuota({ userId: user?.id ?? null, anonKey: ipKey, kind: "analyses" });
  if (!quota.ok) return quotaReached(quota.limit);
  if (mode === "file") {
    const upload = form.get("file");
    if (!(upload instanceof File)) return fail("fileMissing");
    try {
      const read = await readUpload(upload);
      text = read.text;
      textOrigin = read.kind === "pdf" ? "pdf" : "image";
      inputType = read.kind === "pdf" ? "pdf" : "image";
      file = { bytes: read.bytes, mime: read.kind === "pdf" ? "application/pdf" : `image/${read.kind}` };
      extraUsage = read.usage;
    } catch (err) {
      if (err instanceof FileReadError) return fail(err.reason, err.reason === "imageNeedsAi" ? 503 : 400);
      return fail("fileUnreadable");
    }
  }

  // 3. Analyse (règles + vérifications + IA si configurée).
  const report = await runAnalysis({ locale, text, url, textOrigin });
  report.usage.inputTokens += extraUsage.inputTokens;
  report.usage.outputTokens += extraUsage.outputTokens;
  await quota.consume();

  // 4. Enregistrement (si la base est configurée). Sans compte, tout expire au bout de 24 h.
  const analysisId = await persistAnalysis({
    report,
    userId: user?.id ?? null,
    orgId: quota.orgId,
    anonId,
    inputType,
    locale,
    text,
    url,
    file,
    keepInput: true,
  });

  return NextResponse.json(
    { analysisId, inputType, extractedText: textOrigin === "typed" ? null : (text ?? "").slice(0, 2000), report },
    { headers: { "cache-control": "no-store" } },
  );
}
