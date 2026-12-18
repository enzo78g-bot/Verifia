import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/account/data";
import { Skeleton } from "@/components/account/skeleton";
import { Notice } from "@/components/ui/notice";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { BillingButton } from "@/components/billing/billing-button";
import { getUsageSummary } from "@/server/billing/usage";
import { isBillingConfigured } from "@/server/billing/stripe";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).billing.title, robots: { index: false } };
}

export default function BillingPage(props: PageProps<"/[locale]/account/billing">) {
  return (
    <Suspense fallback={<Skeleton lines={5} />}>
      <Billing searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Billing({ searchParams }: { searchParams: PageProps<"/[locale]/account/billing">["searchParams"] }) {
  const [t, locale, params] = await Promise.all([getDictionary(), getLocale(), searchParams]);
  const user = await requireUser(locale);
  const usage = await getUsageSummary(user.id);
  const open = isBillingConfigured();
  const tb = t.billing;
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { dateStyle: "long" });
  const section = "rounded-2xl border border-line bg-surface p-6";
  const limit = (n: number | null) => (n === null ? tb.unlimited : String(n));

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">{tb.title}</h1>
      {params.checkout === "success" && <Notice>{tb.success}</Notice>}
      {!open && <Notice tone="warning">{tb.unavailable}</Notice>}

      <section className={section}>
        <p className="text-sm text-ink-muted">{tb.currentPlan}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <p className="text-2xl font-semibold text-ink">{tb.planNames[usage.plan.code]}</p>
          {usage.plan.orgId && <Badge tone="brand">{tb.viaOrg}</Badge>}
          {usage.status && <Badge>{tb.status} : {usage.status}</Badge>}
        </div>
        {usage.periodEnd && (
          <p className="mt-2 text-sm text-ink-muted">
            {tb.renews} : {dateFmt.format(new Date(usage.periodEnd))}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {open && usage.plan.code === "free" && (
            <BillingButton t={tb} kind="checkout" plan="premium" locale={locale} label={tb.subscribePremium} />
          )}
          {open && usage.hasStripeCustomer && <BillingButton t={tb} kind="portal" locale={locale} label={tb.manage} variant="secondary" />}
        </div>
        {usage.hasStripeCustomer && <p className="mt-2 text-xs text-ink-subtle">{tb.manageHint}</p>}
      </section>

      <section className={section}>
        <h2 className="text-lg font-semibold text-ink">{tb.usageTitle}</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-muted p-4">
            <dt className="text-sm text-ink-muted">{tb.analysesToday}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">
              {usage.analysesToday} / {limit(usage.plan.dailyAnalyses)}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-muted p-4">
            <dt className="text-sm text-ink-muted">{tb.chatMonth}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">
              {usage.chatThisMonth} / {limit(usage.plan.monthlyChat)}
            </dd>
          </div>
        </dl>
      </section>

      <section className={section}>
        <p className="text-sm text-ink-muted">{tb.subscribeProHint}</p>
        <ButtonLink href={`/${locale}/account/organization`} variant="secondary" className="mt-4">
          {tb.goOrg}
        </ButtonLink>
      </section>
    </div>
  );
}
