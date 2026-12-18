import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/account/skeleton";
import { safeNext } from "@/lib/safe-redirect";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).auth.loginTitle, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/[locale]/login">) {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <AuthShell title={t.auth.loginTitle} intro={t.auth.loginIntro} t={t.auth} locale={locale}>
      <Suspense fallback={<Skeleton lines={3} />}>
        <LoginWithParams t={t.auth} locale={locale} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

// Lit ?next= et ?error= à la demande, sans bloquer le reste de la page.
async function LoginWithParams({
  t,
  locale,
  searchParams,
}: {
  t: Dictionary["auth"];
  locale: Locale;
  searchParams: PageProps<"/[locale]/login">["searchParams"];
}) {
  const params = await searchParams;
  const next = safeNext(params.next, `/${locale}/account`);
  const initialError = params.error === "linkInvalid" ? "linkInvalid" : undefined;
  return <LoginForm t={t} locale={locale} next={next} initialError={initialError} />;
}
