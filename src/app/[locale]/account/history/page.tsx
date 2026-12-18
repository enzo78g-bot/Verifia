import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getCategoryNames, listAnalyses, requireUser } from "@/lib/account/data";
import { AnalysesTable } from "@/components/account/analyses-table";
import { Skeleton } from "@/components/account/skeleton";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.nav.history, robots: { index: false } };
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <History />
    </Suspense>
  );
}

async function History() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  await requireUser(locale);
  const [analyses, categories] = await Promise.all([listAnalyses(500), getCategoryNames(locale)]);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">{t.account.nav.history}</h1>
      {analyses.length ? (
        <AnalysesTable rows={analyses} t={t.account} locale={locale} categories={categories} />
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">{t.account.empty}</p>
      )}
    </div>
  );
}
