import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Plans } from "@/components/home/plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.pricing.title };
}

export default async function PricingPage() {
  const t = await getDictionary();
  return (
    <>
      <PageHeader title={t.pricing.title} intro={t.pricing.intro} />
      <Container className="py-16">
        <Plans t={t.plans} />
      </Container>
    </>
  );
}
