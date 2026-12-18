import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type OrgRole = "owner" | "admin" | "analyst" | "viewer";
export type OrgSummary = {
  id: string;
  name: string;
  role: OrgRole;
  plan: "pro" | null;
  subscriptionStatus: string | null;
  members: { userId: string; email: string | null; role: OrgRole; joinedAt: string }[];
  invitations: { id: string; email: string; role: OrgRole; expiresAt: string }[];
  apiKeys: { id: string; name: string; prefix: string; lastUsedAt: string | null; createdAt: string }[];
  analyses30d: number;
  highRisk30d: number;
};

const ACTIVE = ["active", "trialing", "past_due"];

/** Organisations de l'utilisateur, avec le détail visible selon son rôle. */
export async function listMyOrganizations(userId: string): Promise<OrgSummary[]> {
  const admin = createAdminClient();
  if (!admin) return [];
  const { data: memberships } = await admin.from("organization_members").select("org_id, role, organizations(id, name)").eq("user_id", userId);
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const out: OrgSummary[] = [];
  for (const m of memberships ?? []) {
    const org = (Array.isArray(m.organizations) ? m.organizations[0] : m.organizations) as { id: string; name: string } | null;
    if (!org) continue;
    const role = m.role as OrgRole;
    const isAdmin = role === "owner" || role === "admin";
    const [sub, members, invitations, keys, total, high] = await Promise.all([
      admin.from("subscriptions").select("plan, status").eq("org_id", org.id).in("status", ACTIVE).limit(1).maybeSingle(),
      admin.from("organization_members").select("user_id, role, created_at").eq("org_id", org.id),
      isAdmin ? admin.from("organization_invitations").select("id, email, role, expires_at").eq("org_id", org.id).is("accepted_at", null).gt("expires_at", new Date().toISOString()) : Promise.resolve({ data: [] }),
      isAdmin ? admin.from("api_keys").select("id, name, prefix, last_used_at, created_at").eq("org_id", org.id).is("revoked_at", null) : Promise.resolve({ data: [] }),
      admin.from("analyses").select("id", { count: "exact", head: true }).eq("org_id", org.id).gte("created_at", since),
      admin.from("analyses").select("id", { count: "exact", head: true }).eq("org_id", org.id).eq("risk_level", "high").gte("created_at", since),
    ]);
    const memberRows = (members.data ?? []) as { user_id: string; role: OrgRole; created_at: string }[];
    const emails = await Promise.all(memberRows.map((r) => admin.auth.admin.getUserById(r.user_id).then((u) => u.data.user?.email ?? null).catch(() => null)));
    out.push({
      id: org.id,
      name: org.name,
      role,
      plan: sub.data ? "pro" : null,
      subscriptionStatus: (sub.data?.status as string | undefined) ?? null,
      members: memberRows.map((r, i) => ({ userId: r.user_id, email: emails[i], role: r.role, joinedAt: r.created_at })),
      invitations: ((invitations.data ?? []) as { id: string; email: string; role: OrgRole; expires_at: string }[]).map((i) => ({ id: i.id, email: i.email, role: i.role, expiresAt: i.expires_at })),
      apiKeys: ((keys.data ?? []) as { id: string; name: string; prefix: string; last_used_at: string | null; created_at: string }[]).map((k) => ({ id: k.id, name: k.name, prefix: k.prefix, lastUsedAt: k.last_used_at, createdAt: k.created_at })),
      analyses30d: total.count ?? 0,
      highRisk30d: high.count ?? 0,
    });
  }
  return out;
}

export async function roleIn(orgId: string, userId: string): Promise<OrgRole | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin.from("organization_members").select("role").eq("org_id", orgId).eq("user_id", userId).maybeSingle();
  return (data?.role as OrgRole | undefined) ?? null;
}

export async function orgHasPro(orgId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;
  const { data } = await admin.from("subscriptions").select("id").eq("org_id", orgId).eq("plan", "pro").in("status", ACTIVE).limit(1).maybeSingle();
  return Boolean(data);
}
