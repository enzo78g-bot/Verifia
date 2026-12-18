import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sha256 } from "@/lib/hash";
import type { ChatContext } from "./prompt";

/**
 * Charge le contexte d'une analyse enregistrée, seulement si elle appartient
 * à la personne (compte ou session anonyme). Renvoie null sinon.
 */
export async function loadAnalysisContext(analysisId: string, who: { userId: string | null; anonId: string | null }): Promise<{ ctx: ChatContext; history: { role: "user" | "assistant"; content: string }[] } | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin
    .from("analyses")
    .select("id, user_id, anon_session_hash, score, risk_level, category_code, limitations, expires_at, analysis_inputs(text_content, url), analysis_signals(code, source, evidence), chat_messages(role, content, created_at)")
    .eq("id", analysisId)
    .maybeSingle();
  if (!data) return null;
  const owner = who.userId ? data.user_id === who.userId : Boolean(who.anonId) && data.anon_session_hash === sha256(`anon:${who.anonId}`);
  if (!owner) return null;
  if (data.expires_at && new Date(data.expires_at) < new Date()) return null;
  const input = Array.isArray(data.analysis_inputs) ? data.analysis_inputs[0] : data.analysis_inputs;
  const history = ((data.chat_messages ?? []) as { role: "user" | "assistant"; content: string; created_at: string }[])
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map(({ role, content }) => ({ role, content }));
  return {
    ctx: {
      text: input?.text_content ?? input?.url ?? "",
      score: data.score,
      level: data.risk_level,
      category: data.category_code,
      signals: (data.analysis_signals ?? []) as ChatContext["signals"],
      limitations: data.limitations ?? [],
    },
    history,
  };
}

export async function saveChatTurn(analysisId: string, user: string, assistant: string, usage: { input: number; output: number }) {
  const admin = createAdminClient();
  if (!admin) return;
  await admin.from("chat_messages").insert([
    { analysis_id: analysisId, role: "user", content: user.slice(0, 8000) },
    { analysis_id: analysisId, role: "assistant", content: assistant.slice(0, 8000), input_tokens: usage.input, output_tokens: usage.output },
  ]);
}
