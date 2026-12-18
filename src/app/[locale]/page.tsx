import { ArrowRight, CheckCircle2, ClipboardPaste, ListChecks, ScanSearch, Scale, Lock, Lightbulb, EyeOff } from "lucide-react";
import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href } from "@/lib/routes";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { Checker } from "@/components/checker/checker";
import { Categories } from "@/components/home/categories";
import { Plans } from "@/components/home/plans";
import { FaqList } from "@/components/home/faq-list";

const stepIcons = [ClipboardPaste, ScanSearch, ListChecks];
const advantageIcons = [Scale, EyeOff, Lock, Lightbulb];

export default async function HomePage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    <>
      {/* 1. Proposition de valeur + 2. zone de vérification */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-brand-50 via-surface to-surface">
        <Container className="grid items-start gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div className="lg:pt-6">
            <p className="text-sm font-medium text-brand-700">{t.home.eyebrow}</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{t.home.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg text-ink-muted">{t.home.heroSubtitle}</p>
            <ul className="mt-8 space-y-3">
              {t.home.heroPoints.map((point) => (
                <li key={point} className="flex items-center gap-3 text-ink">
                  <CheckCircle2 aria-hidden className="size-5 text-brand-600" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div id="verifier">
            <Checker t={t.checker} tr={t.result} locale={locale} categoryNames={t.categories} ta={t.assistant} pricingHref={href(locale, "pricing")} assistantEnabled={Boolean(process.env.ANTHROPIC_API_KEY)} communityHref={href(locale, "community")} communityLabel={t.community.fromResult} />
          </div>
        </Container>
      </section>

      {/* 3. Types d'arnaques */}
      <section className="py-20">
        <Container>
          <SectionHeading title={t.home.typesTitle} subtitle={t.home.typesSubtitle} />
          <div className="mt-12">
            <Categories t={t.categories} soon={t.home.soon} />
          </div>
        </Container>
      </section>

      {/* 4. Fonctionnement */}
      <section className="border-y border-line bg-surface-muted py-20">
        <Container>
          <SectionHeading title={t.home.stepsTitle} subtitle={t.home.stepsSubtitle} />
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {t.steps.map((step, i) => {
              const Icon = stepIcons[i] ?? ScanSearch;
              return (
                <li key={step.title} className="rounded-2xl border border-line bg-surface p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <span className="text-sm font-medium text-ink-subtle">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted">{step.body}</p>
                </li>
              );
            })}
          </ol>
          <div className="mt-8 text-center">
            <Link href={href(locale, "howItWorks")} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              {t.nav.howItWorks}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </Container>
      </section>

      {/* 5. Avantages */}
      <section className="py-20">
        <Container>
          <SectionHeading title={t.home.advantagesTitle} />
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.advantages.map((adv, i) => {
              const Icon = advantageIcons[i] ?? Scale;
              return (
                <li key={adv.title}>
                  <Icon aria-hidden className="size-6 text-brand-600" />
                  <h3 className="mt-4 font-semibold text-ink">{adv.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted">{adv.body}</p>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* 6. Offres */}
      <section className="border-y border-line bg-surface-muted py-20">
        <Container>
          <SectionHeading title={t.home.plansTitle} subtitle={t.home.plansSubtitle} />
          <div className="mt-12">
            <Plans t={t.plans} />
          </div>
        </Container>
      </section>

      {/* 7. FAQ */}
      <section className="py-20">
        <Container className="max-w-3xl">
          <SectionHeading title={t.home.faqTitle} />
          <div className="mt-10">
            <FaqList items={t.faq.slice(0, 4)} />
          </div>
          <div className="mt-6 text-center">
            <Link href={href(locale, "faq")} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              {t.home.faqLink}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
