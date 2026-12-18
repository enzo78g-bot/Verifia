import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { ANON_DAILY_ANALYSES, getUserPlan } from "./plans";

export type QuotaKind = "analyses" | "chat_messages";
export type Quota = { ok: boolean; limit: number | null; used: number; orgId: string | null; consume: () => Promise<void> };

/**
 * Vérifie le quota avant le travail, puis le consomme après un succès.
 * Comptage en base (usage_counters) si Supabase est configuré, sinon en
 * mémoire/Upstash via rateLimit (une fenêtre d'un jour ou d'un mois).
 */
export async function checkQuota(args: { userId: string | null; anonKey: string; kind: QuotaKind }): Promise<Quota> {
  const plan = args.userId ? await getUserPlan(args.userId) : null;
  // Essai de l'assistant pour les comptes gratuits, réglable (0 par défaut).
  const freeChat = Math.max(0, Number(process.env.ASSISTANT_FREE_MESSAGES ?? 0) || 0);
  const limit =
    args.kind === "analyses"
      ? plan
        ? plan.dailyAnalyses
        : ANON_DAILY_ANALYSES
      : plan
        ? plan.code === "free"
          ? Math.max(plan.monthlyChat ?? 0, freeChat)
          : plan.monthlyChat
        : 0;
  const subject = plan?.orgId ? `org:${plan.orgId}` : args.userId ? `user:${args.userId}` : `anon:${args.anonKey}`;
  const windowSeconds = args.kind === "analyses" ? 86_400 : 31 * 86_400;
  const admin = createAdminClient();

  if (limit === 0) return { ok: false, limit, used: 0, orgId: plan?.orgId ?? null, consume: async () => {} };

  let used = 0;
  if (admin) {
    const period = args.kind === "analyses" ? new Date().toISOString().slice(0, 10) : `${new Date().toISOString().slice(0, 7)}-01`;
    const { data } = await admin.from("usage_counters").select("analyses, chat_messages").eq("subject", subject).eq("period", period).maybeSingle();
    used = data ? Number(args.kind === "analyses" ? data.analyses : data.chat_messages) : 0;
    const ok = limit === null || used < limit;
    return {
      ok,
      limit,
      used,
      orgId: plan?.orgId ?? null,
      consume: async () => {
        await admin.rpc("increment_usage", { p_subject: subject, p_kind: args.kind, p_user_id: args.userId });
      },
    };
  }

  // Sans base : chaque tentative compte (Upstash si configuré, sinon mémoire).
  if (limit === null) return { ok: true, limit, used, orgId: plan?.orgId ?? null, consume: async () => {} };
  const state = await rateLimit(`quota:${args.kind}:${subject}`, limit, windowSeconds);
  return { ok: state.ok, limit, used: limit - state.remaining, orgId: plan?.orgId ?? null, consume: async () => {} };
}
