import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.signupTitle };
}

export default async function SignupPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={t.auth.signupTitle} intro={t.auth.signupIntro} t={t.auth} locale={locale}>
      <SignupForm t={t.auth} locale={locale} legal={{ terms: t.footer.terms, privacy: t.footer.privacy }} />
    </AuthShell>
  );
}
