import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Notice } from "@/components/ui/notice";
import { Plans } from "@/components/home/plans";
import { ButtonLink } from "@/components/ui/button";
import { BillingButton } from "@/components/billing/billing-button";
import { getDisplayPrices, isBillingConfigured } from "@/server/billing/stripe";
import { href } from "@/lib/routes";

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
        <Suspense fallback={<Plans t={t.plans} />}>
          <PricingPlans />
        </Suspense>
      </Container>
    </>
  );
}

async function PricingPlans() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const open = isBillingConfigured();
  const prices = open ? await getDisplayPrices(locale) : undefined;
  return (
    <>
      {!open && (
        <Notice tone="warning" className="mb-8">
          {t.billing.unavailable}
        </Notice>
      )}
      <Plans
        t={t.plans}
        prices={prices}
        actions={{
          free: (
            <ButtonLink href={href(locale, "check")} variant="secondary" className="w-full">
              {t.plans.free.cta}
            </ButtonLink>
          ),
          premium: open ? (
            <BillingButton t={t.billing} kind="checkout" plan="premium" locale={locale} label={t.plans.subscribe} loginHref={`/${locale}/login?next=/${locale}/pricing`} />
          ) : undefined,
          pro: open ? (
            <ButtonLink href={`/${locale}/account/organization`} variant="secondary" className="w-full">
              {t.billing.goOrg}
            </ButtonLink>
          ) : undefined,
        }}
      />
    </>
  );
}
