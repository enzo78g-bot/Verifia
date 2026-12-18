import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.forgotTitle, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={t.auth.forgotTitle} intro={t.auth.forgotIntro} t={t.auth} locale={locale}>
      <ForgotForm t={t.auth} locale={locale} />
    </AuthShell>
  );
}
