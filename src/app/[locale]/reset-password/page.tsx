import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.resetTitle, robots: { index: false } };
}

export default async function ResetPasswordPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={t.auth.resetTitle} t={t.auth} locale={locale}>
      <ResetForm t={t.auth} locale={locale} />
    </AuthShell>
  );
}
