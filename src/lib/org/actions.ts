"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/account/data";
import { sha256 } from "@/lib/hash";
import { siteUrl } from "@/lib/site-url";
import { orgHasPro, roleIn } from "./data";

export type OrgState = {
  error?: "generic" | "unavailable" | "forbidden" | "nameInvalid" | "emailInvalid" | "tooManyOrgs" | "proRequired" | "seatsFull" | "alreadyMember" | "keyName";
  done?: boolean;
  inviteLink?: string;
  apiKey?: string;
};

const MAX_OWNED_ORGS = 3;
const MAX_API_KEYS = 10;

async function context() {
  const user = await getSessionUser();
  const admin = createAdminClient();
  return { user, admin };
}

async function audit(admin: NonNullable<ReturnType<typeof createAdminClient>>, actor: string, action: string, orgId: string, metadata: Record<string, unknown> = {}) {
  await admin.from("audit_logs").insert({ actor_id: actor, action, target_type: "organization", target_id: orgId, metadata });
}

export async function createOrganization(_: OrgState, form: FormData): Promise<OrgState> {
  const { user, admin } = await context();
  if (!admin) return { error: "unavailable" };
  if (!user) return { error: "forbidden" };
  const name = z.string().trim().min(2).max(120).safeParse(form.get("name"));
  if (!name.success) return { error: "nameInvalid" };
  const { count } = await admin.from("organization_members").select("org_id", { count: "exact", head: true }).eq("user_id", user.id).eq("role", "owner");
  if ((count ?? 0) >= MAX_OWNED_ORGS) return { error: "tooManyOrgs" };
  const { data: org, error } = await admin.from("organizations").insert({ name: name.data, created_by: user.id }).select("id").single();
  if (error || !org) return { error: "generic" };
  await admin.from("organization_members").insert({ org_id: org.id, user_id: user.id, role: "owner" });
  await audit(admin, user.id, "org.created", org.id);
  revalidatePath("/[locale]/account", "layout");
  return { done: true };
}

export async function inviteMember(_: OrgState, form: FormData): Promise<OrgState> {
  const { user, admin } = await context();
  if (!admin) return { error: "unavailable" };
  if (!user) return { error: "forbidden" };
  const parsed = z
    .object({ orgId: z.uuid(), email: z.string().trim().toLowerCase().pipe(z.email()), role: z.enum(["admin", "analyst", "viewer"]), locale: z.enum(["fr", "en"]) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "emailInvalid" };
  const { orgId, email, role, locale } = parsed.data;
  const myRole = await roleIn(orgId, user.id);
  if (myRole !== "owner" && myRole !== "admin") return { error: "forbidden" };
  if (!(await orgHasPro(orgId))) return { error: "proRequired" };

  const [{ count: members }, { count: pending }] = await Promise.all([
    admin.from("organization_members").select("user_id", { count: "exact", head: true }).eq("org_id", orgId),
    admin.from("organization_invitations").select("id", { count: "exact", head: true }).eq("org_id", orgId).is("accepted_at", null).gt("expires_at", new Date().toISOString()),
  ]);
  const { data: plan } = await admin.from("plans").select("max_members").eq("code", "pro").maybeSingle();
  const seats = (plan?.max_members as number | undefined) ?? 25;
  if ((members ?? 0) + (pending ?? 0) >= seats) return { error: "seatsFull" };

  const token = randomBytes(32).toString("base64url");
  const { error } = await admin.from("organization_invitations").insert({ org_id: orgId, email, role, token_hash: sha256(token), invited_by: user.id });
  if (error) return { error: "generic" };
  await audit(admin, user.id, "org.invited", orgId, { role });
  revalidatePath("/[locale]/account", "layout");
  // Aucun service d'e-mail n'est branché : le lien est affiché une seule fois pour être transmis.
  return { done: true, inviteLink: `${await siteUrl()}/api/org/invitations/accept?token=${token}&locale=${locale}` };
}

export async function revokeInvitation(form: FormData) {
  const { user, admin } = await context();
  const ids = z.object({ orgId: z.uuid(), id: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!user || !admin || !ids.success) return;
  const myRole = await roleIn(ids.data.orgId, user.id);
  if (myRole !== "owner" && myRole !== "admin") return;
  await admin.from("organization_invitations").delete().eq("id", ids.data.id).eq("org_id", ids.data.orgId);
  revalidatePath("/[locale]/account", "layout");
}

export async function changeMemberRole(form: FormData) {
  const { user, admin } = await context();
  const p = z.object({ orgId: z.uuid(), userId: z.uuid(), role: z.enum(["admin", "analyst", "viewer"]) }).safeParse(Object.fromEntries(form));
  if (!user || !admin || !p.success) return;
  const myRole = await roleIn(p.data.orgId, user.id);
  const target = await roleIn(p.data.orgId, p.data.userId);
  // Seul le propriétaire nomme des admins ; personne ne change le rôle du propriétaire.
  if (!target || target === "owner") return;
  if (myRole !== "owner" && !(myRole === "admin" && p.data.role !== "admin" && target !== "admin")) return;
  await admin.from("organization_members").update({ role: p.data.role }).eq("org_id", p.data.orgId).eq("user_id", p.data.userId);
  await audit(admin, user.id, "org.role_changed", p.data.orgId, { user: p.data.userId, role: p.data.role });
  revalidatePath("/[locale]/account", "layout");
}

export async function removeMember(form: FormData) {
  const { user, admin } = await context();
  const p = z.object({ orgId: z.uuid(), userId: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!user || !admin || !p.success) return;
  const myRole = await roleIn(p.data.orgId, user.id);
  const target = await roleIn(p.data.orgId, p.data.userId);
  if (!target || target === "owner") return;
  const leaving = p.data.userId === user.id;
  const allowed = leaving || myRole === "owner" || (myRole === "admin" && target !== "admin");
  if (!allowed) return;
  await admin.from("organization_members").delete().eq("org_id", p.data.orgId).eq("user_id", p.data.userId);
  await audit(admin, user.id, leaving ? "org.left" : "org.member_removed", p.data.orgId, { user: p.data.userId });
  revalidatePath("/[locale]/account", "layout");
}

export async function createApiKey(_: OrgState, form: FormData): Promise<OrgState> {
  const { user, admin } = await context();
  if (!admin) return { error: "unavailable" };
  if (!user) return { error: "forbidden" };
  const p = z.object({ orgId: z.uuid(), name: z.string().trim().min(1).max(80) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "keyName" };
  const myRole = await roleIn(p.data.orgId, user.id);
  if (myRole !== "owner" && myRole !== "admin") return { error: "forbidden" };
  if (!(await orgHasPro(p.data.orgId))) return { error: "proRequired" };
  const { count } = await admin.from("api_keys").select("id", { count: "exact", head: true }).eq("org_id", p.data.orgId).is("revoked_at", null);
  if ((count ?? 0) >= MAX_API_KEYS) return { error: "generic" };

  const secret = `vf_live_${randomBytes(24).toString("base64url")}`;
  const { error } = await admin.from("api_keys").insert({
    org_id: p.data.orgId,
    name: p.data.name,
    prefix: secret.slice(0, 12),
    key_hash: sha256(secret),
    created_by: user.id,
  });
  if (error) return { error: "generic" };
  await audit(admin, user.id, "api_key.created", p.data.orgId, { name: p.data.name });
  revalidatePath("/[locale]/account", "layout");
  return { done: true, apiKey: secret };
}

export async function revokeApiKey(form: FormData) {
  const { user, admin } = await context();
  const p = z.object({ orgId: z.uuid(), id: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!user || !admin || !p.success) return;
  const myRole = await roleIn(p.data.orgId, user.id);
  if (myRole !== "owner" && myRole !== "admin") return;
  await admin.from("api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", p.data.id).eq("org_id", p.data.orgId);
  await audit(admin, user.id, "api_key.revoked", p.data.orgId, { key: p.data.id });
  revalidatePath("/[locale]/account", "layout");
}

