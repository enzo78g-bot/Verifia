import { Container } from "./container";
import { Notice } from "./notice";
import { PageHeader } from "./page-header";

export function LegalPage({ title, draft, paragraphs }: { title: string; draft: string; paragraphs: string[] }) {
  return (
    <>
      <PageHeader title={title} />
      <Container className="max-w-3xl py-16">
        <Notice tone="warning">{draft}</Notice>
        <div className="mt-8 space-y-4 text-ink">
          {paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </Container>
    </>
  );
}
