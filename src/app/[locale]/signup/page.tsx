import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href } from "@/lib/routes";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { ButtonLink } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.auth.signupTitle };
}

// Les comptes arrivent en Phase 3 : aucun formulaire factice d'ici là.
export default async function Page() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <Container className="flex max-w-md flex-col items-center py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">{t.auth.signupTitle}</h1>
      <Notice className="mt-8 text-left">{t.auth.unavailable}</Notice>
      <ButtonLink href={href(locale, "home")} variant="secondary" className="mt-8">
        {t.auth.back}
      </ButtonLink>
    </Container>
  );
}
