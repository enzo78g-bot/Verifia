import { Container } from "./container";

/** En-tête commun des pages secondaires. */
export function PageHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <section className="border-b border-line bg-gradient-to-b from-brand-50/60 to-surface">
      <Container className="py-14 sm:py-20">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-ink-muted">{intro}</p>}
      </Container>
    </section>
  );
}
