import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getCategoryNames, getProfile, listAnalyses, requireUser } from "@/lib/account/data";
import { AnalysesTable } from "@/components/account/analyses-table";
import { Skeleton } from "@/components/account/skeleton";
import { ButtonLink } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.title, robots: { index: false } };
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton lines={5} />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const user = await requireUser(locale);
  const [profile, analyses, categories] = await Promise.all([getProfile(user.id), listAnalyses(100), getCategoryNames(locale)]);
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const stats = [
    { label: t.account.stats.total, value: analyses.length },
    { label: t.account.stats.high, value: analyses.filter((a) => a.risk_level === "high").length },
    { label: t.account.stats.thisMonth, value: analyses.filter((a) => new Date(a.created_at) >= monthStart).length },
  ];
  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">
            {t.account.welcome}
            {profile?.display_name ? `, ${profile.display_name}` : ""}
          </h1>
          {user.email && <p className="mt-1 text-sm text-ink-muted">{user.email}</p>}
        </div>
        <ButtonLink href={`/${locale}/check`}>{t.account.startCheck}</ButtonLink>
      </div>
      <dl className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
            <dt className="text-sm text-ink-muted">{s.label}</dt>
            <dd className="mt-2 text-3xl font-semibold text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">{t.account.recent}</h2>
          {analyses.length > 0 && (
            <Link href={`/${locale}/account/history`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
              {t.account.seeAll}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </div>
        <div className="mt-4">
          {analyses.length ? (
            <AnalysesTable rows={analyses.slice(0, 5)} t={t.account} locale={locale} categories={categories} allowDelete={false} />
          ) : (
            <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">{t.account.empty}</p>
          )}
        </div>
      </section>
    </div>
  );
}
