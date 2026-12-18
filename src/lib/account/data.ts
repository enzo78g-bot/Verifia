import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Locale } from "@/i18n/config";

export type SessionUser = { id: string; email: string | null };

/** Utilisateur connecté, ou null. Ne fait confiance qu'au jeton vérifié (getClaims). */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: (claims.email as string | undefined) ?? null };
}

/** Comme getSessionUser, mais renvoie vers la connexion si personne n'est connecté. */
export async function requireUser(locale: Locale): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/account`);
  return user;
}

export type AnalysisRow = {
  id: string;
  created_at: string;
  input_type: "text" | "url" | "image" | "pdf";
  category_code: string | null;
  status: "pending" | "completed" | "insufficient" | "failed";
  score: number | null;
  risk_level: "low" | "moderate" | "high" | null;
};

/** Analyses visibles par l'utilisateur (RLS : les siennes et celles de son organisation). */
export async function listAnalyses(limit = 100): Promise<AnalysisRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("analyses")
    .select("id, created_at, input_type, category_code, status, score, risk_level")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("Lecture de l'historique impossible");
  return (data ?? []) as AnalysisRow[];
}

export type Profile = { display_name: string | null; locale: Locale; keep_history: boolean };

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, locale, keep_history")
    .eq("id", userId)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function getCategoryNames(locale: Locale): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("scam_categories").select("code, names");
  return Object.fromEntries((data ?? []).map((c: { code: string; names: Record<string, string> }) => [c.code, c.names[locale] ?? c.code]));
}
