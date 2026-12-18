"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { localeFrom, safeNext } from "@/lib/safe-redirect";
import { siteUrl } from "@/lib/site-url";
import { emailSchema, firstIssue, loginSchema, mapAuthError, resetSchema, signupSchema, type FormState } from "./schemas";

const CONSENT_VERSION = "2026-12-18";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "generic" };
  const locale = localeFrom(form.get("locale"));
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "invalidCredentials" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: mapAuthError(error) };
  redirect(safeNext(form.get("next"), `/${locale}/account`));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "generic" };
  const locale = localeFrom(form.get("locale"));
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${await siteUrl()}/auth/confirm?next=/${locale}/account`,
      data: { locale },
    },
  });
  if (error) return { error: mapAuthError(error) };

  // Trace du consentement aux CGU et à la politique de confidentialité.
  const admin = createAdminClient();
  if (admin && data.user) {
    await admin.from("consents").insert([
      { user_id: data.user.id, type: "terms", version: CONSENT_VERSION },
      { user_id: data.user.id, type: "privacy", version: CONSENT_VERSION },
    ]);
  }
  // Réponse identique que l'adresse existe déjà ou non : pas de fuite d'information.
  return { done: true };
}

export async function signOut(form: FormData) {
  const locale = localeFrom(form.get("locale"));
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(`/${locale}`);
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "generic" };
  const locale = localeFrom(form.get("locale"));
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { error: "emailInvalid" };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${await siteUrl()}/auth/confirm?next=/${locale}/reset-password`,
  });
  if (error && mapAuthError(error) === "rateLimited") return { error: "rateLimited" };
  // Même message que l'adresse existe ou non.
  return { done: true };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: "generic" };
  const parsed = resetSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: "sessionExpired" };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: mapAuthError(error) };
  return { done: true };
}
