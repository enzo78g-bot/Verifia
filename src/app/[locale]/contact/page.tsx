import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href } from "@/lib/routes";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Notice } from "@/components/ui/notice";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.contact.title };
}

export default async function ContactPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <>
      <PageHeader title={t.contact.title} />
      <Container className="max-w-3xl space-y-4 py-16">
        <Notice>{t.contact.intro}</Notice>
        <Notice tone="warning">
          {t.contact.urgent}{" "}
          <Link href={href(locale, "prevention")} className="font-medium text-brand-700 underline">
            {t.nav.prevention}
          </Link>
        </Notice>
      </Container>
    </>
  );
}
