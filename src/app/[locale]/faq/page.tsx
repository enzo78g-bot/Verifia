import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { FaqList } from "@/components/home/faq-list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.faqPage.title };
}

export default async function FaqPage() {
  const t = await getDictionary();
  return (
    <>
      <PageHeader title={t.faqPage.title} />
      <Container className="max-w-3xl py-16">
        <FaqList items={t.faq} />
      </Container>
    </>
  );
}
