import "server-only";
import type { Report } from "@/engine/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { sha256 } from "@/lib/hash";

/**
 * Enregistre l'analyse si Supabase est configuré. Sans compte, l'analyse est
 * liée à une empreinte de session anonyme et expire au bout de 24 heures.
 * Les fichiers ne sont pas conservés : seule leur empreinte SHA-256 l'est.
 */
export async function persistAnalysis(args: {
  report: Report;
  userId: string | null;
  orgId?: string | null;
  anonId: string | null;
  inputType: "text" | "url" | "image" | "pdf";
  locale: "fr" | "en";
  text?: string;
  url?: string;
  file?: { bytes: Uint8Array; mime: string };
  keepInput: boolean;
}): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { report } = args;
  const anonymous = !args.userId;
  const { data, error } = await admin
    .from("analyses")
    .insert({
      user_id: args.userId,
      org_id: args.userId ? (args.orgId ?? null) : null,
      anon_session_hash: anonymous ? sha256(`anon:${args.anonId}`) : null,
      input_type: args.inputType,
      category_code: report.category,
      status: report.status,
      score: report.score,
      risk_level: report.level,
      confidence: report.confidence,
      summary: report.aiSummary,
      limitations: report.limitations,
      locale: args.locale,
      engine_version: report.engineVersion,
      input_tokens: report.usage.inputTokens,
      output_tokens: report.usage.outputTokens,
      expires_at: anonymous ? new Date(Date.now() + 24 * 3600 * 1000).toISOString() : null,
    })
    .select("id")
    .single();
  if (error || !data) return null;
  const id = data.id as string;

  const fingerprint = args.file ? sha256(args.file.bytes) : sha256(args.text ?? args.url ?? "");
  await Promise.all([
    admin.from("analysis_inputs").insert({
      analysis_id: id,
      text_content: args.keepInput ? (args.text ?? null) : null,
      url: args.keepInput ? (args.url ?? null) : null,
      sha256: fingerprint,
      mime_type: args.file?.mime ?? null,
      size_bytes: args.file?.bytes.length ?? null,
    }),
    report.suspicious.length + report.reassuring.length > 0
      ? admin.from("analysis_signals").insert(
          [...report.suspicious, ...report.reassuring].map((s) => ({
            analysis_id: id,
            code: s.code,
            polarity: s.polarity,
            source: s.source,
            weight: s.weight,
            evidence: s.evidence?.slice(0, 1000) ?? null,
          })),
        )
      : Promise.resolve(),
    report.checks.length > 0
      ? admin.from("analysis_checks").insert(report.checks.map((c) => ({ analysis_id: id, check_code: c.code, status: c.status, result: c.facts ?? {} })))
      : Promise.resolve(),
  ]);
  return id;
}
