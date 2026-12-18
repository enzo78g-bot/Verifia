import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.developers.title };
}

const requestExample = `curl -X POST https://VOTRE-DOMAINE/api/v1/analyze \\
  -H "Authorization: Bearer vf_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"text": "Votre colis est bloqué, réglez 1,99 € ici : https://exemple.top", "locale": "fr", "store": true}'`;

const responseExample = `{
  "id": "6f1c…",
  "status": "completed",
  "score": 84,
  "risk_level": "high",
  "confidence": 42,
  "category": "sms",
  "signals": {
    "suspicious": [{ "code": "smallFee", "source": "observed", "weight": 0.35, "evidence": "réglez 1,99 €" }],
    "reassuring": []
  },
  "checks": [{ "code": "webRisk", "status": "ok", "facts": { "flagged": false } }],
  "limitations": ["noAi"],
  "recommendations": ["doNotClick", "doNotPay", "askSomeone"],
  "ai_summary": null,
  "engine_version": "2026.12.18-1"
}`;

function Code({ children }: { children: string }) {
  return <pre className="mt-3 overflow-x-auto rounded-xl bg-ink p-4 text-xs leading-relaxed text-white">{children}</pre>;
}

export default async function DevelopersPage() {
  const t = (await getDictionary()).developers;
  return (
    <>
      <PageHeader title={t.title} intro={t.intro} />
      <Container className="max-w-3xl space-y-10 py-12">
        <section>
          <h2 className="text-xl font-semibold text-ink">{t.authTitle}</h2>
          <p className="mt-2 text-ink-muted">{t.authBody}</p>
          <Code>{"Authorization: Bearer vf_live_..."}</Code>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-ink">{t.requestTitle}</h2>
          <p className="mt-2 text-ink-muted">{t.requestBody}</p>
          <Code>{requestExample}</Code>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-ink">{t.responseTitle}</h2>
          <p className="mt-2 text-ink-muted">{t.responseBody}</p>
          <Code>{responseExample}</Code>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-ink">{t.errorsTitle}</h2>
          <table className="mt-3 w-full text-left text-sm">
            <tbody className="divide-y divide-line">
              {t.errorRows.map(([code, label]) => (
                <tr key={code}>
                  <td className="py-2 pr-4 font-mono text-xs text-ink">{code}</td>
                  <td className="py-2 text-ink-muted">{label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-ink">{t.limitsTitle}</h2>
          <p className="mt-2 text-ink-muted">{t.limitsBody}</p>
        </section>
      </Container>
    </>
  );
}
