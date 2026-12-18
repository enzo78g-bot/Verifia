import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserPlan, type PlanLimits } from "./plans";

export type UsageSummary = {
  plan: PlanLimits;
  status: string | null;
  periodEnd: string | null;
  analysesToday: number;
  chatThisMonth: number;
  hasStripeCustomer: boolean;
};

export async function getUsageSummary(userId: string): Promise<UsageSummary> {
  const plan = await getUserPlan(userId);
  const admin = createAdminClient();
  if (!admin) return { plan, status: null, periodEnd: null, analysesToday: 0, chatThisMonth: 0, hasStripeCustomer: false };
  const subject = plan.orgId ? `org:${plan.orgId}` : `user:${userId}`;
  const today = new Date().toISOString().slice(0, 10);
  const month = `${today.slice(0, 7)}-01`;
  const [day, mon, sub] = await Promise.all([
    admin.from("usage_counters").select("analyses").eq("subject", subject).eq("period", today).maybeSingle(),
    admin.from("usage_counters").select("chat_messages").eq("subject", subject).eq("period", month).maybeSingle(),
    admin.from("subscriptions").select("status, current_period_end, stripe_customer_id").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return {
    plan,
    status: (sub.data?.status as string | undefined) ?? null,
    periodEnd: (sub.data?.current_period_end as string | undefined) ?? null,
    analysesToday: Number(day.data?.analyses ?? 0),
    chatThisMonth: Number(mon.data?.chat_messages ?? 0),
    hasStripeCustomer: Boolean(sub.data?.stripe_customer_id),
  };
}
