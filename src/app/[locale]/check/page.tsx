import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Checker } from "@/components/checker/checker";
import { href } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.nav.check };
}

export default async function CheckPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <>
      <PageHeader title={t.home.heroTitle} intro={t.home.heroSubtitle} />
      <Container className="max-w-3xl py-12">
        <Checker t={t.checker} tr={t.result} locale={locale} categoryNames={t.categories} ta={t.assistant} pricingHref={href(locale, "pricing")} assistantEnabled={Boolean(process.env.ANTHROPIC_API_KEY)} communityHref={href(locale, "community")} communityLabel={t.community.fromResult} />
      </Container>
    </>
  );
}
