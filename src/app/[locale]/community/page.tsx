import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Notice } from "@/components/ui/notice";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/account/skeleton";
import { ReportForm } from "@/components/community/report-form";
import { listApprovedReports } from "@/lib/admin/data";
import { getSessionUser } from "@/lib/account/data";
import { CATEGORY_CODES } from "@/engine/types";
import { cn } from "@/lib/cn";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.community.title };
}

export default async function CommunityPage(props: PageProps<"/[locale]/community">) {
  const t = await getDictionary();
  return (
    <>
      <PageHeader title={t.community.title} intro={t.community.intro} />
      <Container className="grid gap-10 py-12 lg:grid-cols-[1fr_24rem]">
        <div>
          <Notice className="mb-6">{t.community.notice}</Notice>
          <Suspense fallback={<Skeleton lines={5} />}>
            <ReportList searchParams={props.searchParams} />
          </Suspense>
        </div>
        <aside className="h-fit rounded-2xl border border-line bg-surface p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-ink">{t.community.formTitle}</h2>
          <p className="mt-1 mb-4 text-sm text-ink-muted">{t.community.formIntro}</p>
          <Suspense fallback={<Skeleton lines={3} />}>
            <ReportPanel />
          </Suspense>
        </aside>
      </Container>
    </>
  );
}

async function ReportPanel() {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getSessionUser()]);
  if (!user) {
    return (
      <div>
        <p className="text-sm text-ink-muted">{t.community.loginNeeded}</p>
        <ButtonLink href={`/${locale}/login?next=/${locale}/community`} className="mt-3">
          {t.community.login}
        </ButtonLink>
      </div>
    );
  }
  return <ReportForm t={t.community} categories={t.categories} pending={t.auth.pending} />;
}

async function ReportList({ searchParams }: { searchParams: PageProps<"/[locale]/community">["searchParams"] }) {
  const [t, locale, params] = await Promise.all([getDictionary(), getLocale(), searchParams]);
  const raw = typeof params.category === "string" ? params.category : undefined;
  const category = raw && (CATEGORY_CODES as readonly string[]).includes(raw) ? raw : undefined;
  const reports = await listApprovedReports(category);
  if (reports === null) return <Notice tone="warning">{t.community.unavailable}</Notice>;
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium" });
  const chip = (active: boolean) => cn("rounded-full border px-3 py-1 text-xs", active ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line text-ink-muted hover:text-ink");
  return (
    <>
      <nav aria-label={t.community.filter} className="mb-6 flex flex-wrap gap-2">
        <Link href={`/${locale}/community`} className={chip(!category)}>
          {t.community.all}
        </Link>
        {CATEGORY_CODES.map((code) => (
          <Link key={code} href={`/${locale}/community?category=${code}`} className={chip(category === code)}>
            {t.categories[code].title}
          </Link>
        ))}
      </nav>
      {reports.length === 0 ? (
        <p className="text-sm text-ink-muted">{t.community.empty}</p>
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="brand">{t.categories[r.category_code as (typeof CATEGORY_CODES)[number]]?.title ?? r.category_code}</Badge>
                <time className="text-xs text-ink-subtle" dateTime={r.created_at}>
                  {dateFmt.format(new Date(r.created_at))}
                </time>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{r.anonymized_text}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
