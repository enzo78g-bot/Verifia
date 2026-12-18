import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type PlanCode = "free" | "premium" | "pro";
export type PlanLimits = { code: PlanCode; dailyAnalyses: number | null; monthlyChat: number | null; orgId: string | null };

/** Valeurs par défaut identiques à supabase/seed.sql, utilisées si la base n'est pas joignable. */
export const DEFAULT_PLANS: Record<PlanCode, Omit<PlanLimits, "orgId">> = {
  free: { code: "free", dailyAnalyses: 10, monthlyChat: 0 },
  premium: { code: "premium", dailyAnalyses: 100, monthlyChat: 300 },
  pro: { code: "pro", dailyAnalyses: null, monthlyChat: 2000 },
};
/** Visiteurs sans compte : quota plus bas, compté par adresse IP hachée. */
export const ANON_DAILY_ANALYSES = 5;

const ACTIVE = ["active", "trialing", "past_due"];

/** Offre effective : abonnement personnel actif, sinon celui d'une organisation dont on est membre. */
export async function getUserPlan(userId: string): Promise<PlanLimits> {
  const admin = createAdminClient();
  if (!admin) return { ...DEFAULT_PLANS.free, orgId: null };
  const [personal, memberships] = await Promise.all([
    admin.from("subscriptions").select("plan, status").eq("user_id", userId).in("status", ACTIVE).maybeSingle(),
    admin.from("organization_members").select("org_id").eq("user_id", userId),
  ]);
  let code: PlanCode = (personal.data?.plan as PlanCode | undefined) ?? "free";
  let orgId: string | null = null;
  const orgIds = (memberships.data ?? []).map((m) => m.org_id as string);
  if (code === "free" && orgIds.length > 0) {
    const { data } = await admin.from("subscriptions").select("plan, org_id").in("org_id", orgIds).in("status", ACTIVE).limit(1).maybeSingle();
    if (data) {
      code = data.plan as PlanCode;
      orgId = data.org_id as string;
    }
  }
  const { data: plan } = await admin.from("plans").select("daily_analyses, monthly_chat_messages").eq("code", code).maybeSingle();
  return {
    code,
    orgId,
    dailyAnalyses: plan ? (plan.daily_analyses as number | null) : DEFAULT_PLANS[code].dailyAnalyses,
    monthlyChat: plan ? (plan.monthly_chat_messages as number | null) : DEFAULT_PLANS[code].monthlyChat,
  };
}
