import "server-only";
import { notFound, redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser, type SessionUser } from "@/lib/account/data";
import type { Locale } from "@/i18n/config";

export type AppRole = "user" | "moderator" | "admin";
const rank: Record<AppRole, number> = { user: 0, moderator: 1, admin: 2 };

/** Rôle lu en base (jamais depuis le navigateur ni depuis le jeton). */
export async function getAppRole(userId: string): Promise<AppRole> {
  const admin = createAdminClient();
  if (!admin) return "user";
  const { data } = await admin.from("profiles").select("role").eq("id", userId).maybeSingle();
  return (data?.role as AppRole | undefined) ?? "user";
}

/**
 * Protège une page d'administration côté serveur. Une personne sans le rôle
 * voit une page 404 (on ne révèle pas l'existence de l'administration).
 */
export async function requireStaff(locale: Locale, min: Exclude<AppRole, "user">): Promise<SessionUser & { role: AppRole }> {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/admin`);
  const role = await getAppRole(user.id);
  if (rank[role] < rank[min]) notFound();
  return { ...user, role };
}

/** Variante pour les actions serveur : renvoie null au lieu de rediriger. */
export async function staffOrNull(min: Exclude<AppRole, "user">) {
  const user = await getSessionUser();
  if (!user) return null;
  const role = await getAppRole(user.id);
  return rank[role] >= rank[min] ? { ...user, role } : null;
}
