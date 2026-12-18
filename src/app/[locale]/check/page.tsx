import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Checker } from "@/components/checker/checker";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.nav.check };
}

export default async function CheckPage() {
  const t = await getDictionary();
  return (
    <>
      <PageHeader title={t.home.heroTitle} intro={t.home.heroSubtitle} />
      <Container className="max-w-3xl py-12">
        <Checker t={t.checker} />
      </Container>
    </>
  );
}
