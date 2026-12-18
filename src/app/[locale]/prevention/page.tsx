import type { Metadata } from "next";
import { ExternalLink, Phone } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.prevention.title };
}

export default async function PreventionPage() {
  const t = (await getDictionary()).prevention;
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <Container className="grid gap-12 py-16 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{t.reflexesTitle}</h2>
          <ol className="mt-6 space-y-4">
            {t.reflexes.map((item, i) => (
              <li key={item} className="flex gap-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-medium text-brand-700">
                  {i + 1}
                </span>
                <p className="text-ink">{item}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="rounded-2xl border border-risk-high/20 bg-risk-high-bg p-6">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{t.victimTitle}</h2>
          <ol className="mt-6 list-decimal space-y-3 pl-5 text-ink">
            {t.victimSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </Container>
      <Container className="pb-20">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">{t.resourcesTitle}</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.resources.map((r) => {
            const isPhone = r.href.startsWith("tel:");
            return (
              <li key={r.name}>
                <a
                  href={r.href}
                  {...(isPhone ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand-300"
                >
                  <span className="flex items-center justify-between gap-2 font-medium text-ink">
                    {r.name}
                    {isPhone ? (
                      <Phone aria-hidden className="size-4 text-brand-600" />
                    ) : (
                      <ExternalLink aria-hidden className="size-4 text-brand-600" />
                    )}
                  </span>
                  <span className="mt-2 text-sm text-ink-muted">{r.body}</span>
                </a>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-xs text-ink-subtle">{t.sourcesNote}</p>
      </Container>
    </>
  );
}
