import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.howItWorks.title };
}

const tones = ["low", "mid", "high"] as const;

export default async function HowItWorksPage() {
  const t = (await getDictionary()).howItWorks;
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <Container className="max-w-4xl space-y-16 py-16">
        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{t.layersTitle}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2">
            {t.layers.map((layer, i) => (
              <li key={layer.title} className="rounded-2xl border border-line bg-surface p-6">
                <span className="text-sm font-medium text-brand-700">{i + 1}</span>
                <h3 className="mt-2 font-semibold text-ink">{layer.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{layer.body}</p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{t.scoreTitle}</h2>
          <p className="mt-4 text-ink-muted">{t.scoreBody}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {t.levels.map((level, i) => (
              <li key={level.range} className="flex items-center justify-between rounded-xl border border-line p-4">
                <span className="font-mono text-sm text-ink">{level.range}</span>
                <Badge tone={tones[i]}>{level.label}</Badge>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{t.confidenceTitle}</h2>
          <p className="mt-4 text-ink-muted">{t.confidenceBody}</p>
        </section>
      </Container>
    </>
  );
}
