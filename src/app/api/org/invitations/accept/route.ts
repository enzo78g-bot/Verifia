import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/account/data";
import { sha256 } from "@/lib/hash";

/** Accepte une invitation : il faut être connecté avec l'adresse e-mail invitée. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const locale = request.nextUrl.searchParams.get("locale") === "en" ? "en" : "fr";
  const to = (path: string) => NextResponse.redirect(new URL(`/${locale}${path}`, request.url));
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return to("/account/organization?invite=invalid");

  const user = await getSessionUser();
  if (!user) {
    const next = `/api/org/invitations/accept?token=${token}&locale=${locale}`;
    return to(`/login?next=${encodeURIComponent(next)}`);
  }
  const admin = createAdminClient();
  if (!admin) return to("/account/organization?invite=invalid");

  const { data: invite } = await admin
    .from("organization_invitations")
    .select("id, org_id, email, role, expires_at, accepted_at")
    .eq("token_hash", sha256(token))
    .maybeSingle();
  if (!invite || invite.accepted_at || new Date(invite.expires_at) < new Date()) return to("/account/organization?invite=invalid");
  if ((user.email ?? "").toLowerCase() !== String(invite.email).toLowerCase()) return to("/account/organization?invite=wrongEmail");

  await admin.from("organization_members").upsert({ org_id: invite.org_id, user_id: user.id, role: invite.role }, { onConflict: "org_id,user_id", ignoreDuplicates: true });
  await admin.from("organization_invitations").update({ accepted_at: new Date().toISOString() }).eq("id", invite.id);
  await admin.from("audit_logs").insert({ actor_id: user.id, action: "org.joined", target_type: "organization", target_id: invite.org_id });
  return to("/account/organization?invite=accepted");
}
