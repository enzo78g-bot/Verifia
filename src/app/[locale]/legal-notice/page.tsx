import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { LegalPage } from "@/components/ui/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.legal.noticeTitle };
}

export default async function Page() {
  const t = (await getDictionary()).legal;
  return <LegalPage title={t.noticeTitle} draft={t.draft} paragraphs={t.notice} />;
}
