import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Coût indicatif Claude Haiku 5.5 (USD par million de jetons, ≤100K de contexte). */
const PRICE_IN = 0.1;
const PRICE_OUT = 0.5;

export type AdminStats = {
  users: number;
  analyses7d: number;
  analyses30d: number;
  byLevel: Record<"low" | "moderate" | "high" | "insufficient", number>;
  byCategory: { code: string; count: number }[];
  pendingReports: number;
  activeSubscriptions: { premium: number; pro: number };
  aiCost30dUsd: number;
  tokens30d: { input: number; output: number };
};

export async function getAdminStats(): Promise<AdminStats | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const d7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const d30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [users, a7, recent, pending, subs] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("analyses").select("id", { count: "exact", head: true }).gte("created_at", d7),
    admin.from("analyses").select("status, risk_level, category_code, input_tokens, output_tokens").gte("created_at", d30).limit(50_000),
    admin.from("community_reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("subscriptions").select("plan").in("status", ["active", "trialing", "past_due"]),
  ]);
  const rows = (recent.data ?? []) as { status: string; risk_level: string | null; category_code: string | null; input_tokens: number; output_tokens: number }[];
  const byLevel = { low: 0, moderate: 0, high: 0, insufficient: 0 };
  const cats = new Map<string, number>();
  let input = 0;
  let output = 0;
  for (const r of rows) {
    if (r.status === "insufficient") byLevel.insufficient++;
    else if (r.risk_level) byLevel[r.risk_level as "low" | "moderate" | "high"]++;
    if (r.category_code) cats.set(r.category_code, (cats.get(r.category_code) ?? 0) + 1);
    input += r.input_tokens;
    output += r.output_tokens;
  }
  const plans = (subs.data ?? []) as { plan: string }[];
  return {
    users: users.count ?? 0,
    analyses7d: a7.count ?? 0,
    analyses30d: rows.length,
    byLevel,
    byCategory: [...cats].map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count),
    pendingReports: pending.count ?? 0,
    activeSubscriptions: { premium: plans.filter((p) => p.plan === "premium").length, pro: plans.filter((p) => p.plan === "pro").length },
    aiCost30dUsd: Math.round(((input * PRICE_IN + output * PRICE_OUT) / 1_000_000) * 100) / 100,
    tokens30d: { input, output },
  };
}

export async function listPendingReports() {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin.from("community_reports").select("id, category_code, anonymized_text, created_at").eq("status", "pending").order("created_at").limit(50);
  return (data ?? []) as { id: string; category_code: string; anonymized_text: string; created_at: string }[];
}

export async function listUsers(page = 1) {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin.auth.admin.listUsers({ page, perPage: 50 });
  const users = data?.users ?? [];
  const { data: profiles } = await admin.from("profiles").select("id, role, display_name").in("id", users.map((u) => u.id));
  const roles = new Map((profiles ?? []).map((p) => [p.id as string, p.role as string]));
  return users.map((u) => ({ id: u.id, email: u.email ?? null, createdAt: u.created_at, confirmed: Boolean(u.email_confirmed_at), role: (roles.get(u.id) ?? "user") as "user" | "moderator" | "admin" }));
}

export async function listCategories() {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin.from("scam_categories").select("code, active, sort_order").order("sort_order");
  return (data ?? []) as { code: string; active: boolean; sort_order: number }[];
}

export async function listIndicators() {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin.from("known_indicators").select("id, kind, value, is_hashed, source, validated_at, created_at").order("created_at", { ascending: false }).limit(100);
  return (data ?? []) as { id: string; kind: string; value: string; is_hashed: boolean; source: string; validated_at: string | null; created_at: string }[];
}

export async function listAudit() {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data } = await admin.from("audit_logs").select("id, actor_id, action, target_type, target_id, created_at").order("id", { ascending: false }).limit(100);
  return (data ?? []) as { id: number; actor_id: string | null; action: string; target_type: string | null; target_id: string | null; created_at: string }[];
}

export async function listApprovedReports(category?: string) {
  const admin = createAdminClient();
  if (!admin) return null;
  let q = admin.from("community_reports").select("id, category_code, anonymized_text, created_at").eq("status", "approved").order("created_at", { ascending: false }).limit(50);
  if (category) q = q.eq("category_code", category);
  const { data } = await q;
  return (data ?? []) as { id: string; category_code: string; anonymized_text: string; created_at: string }[];
}
