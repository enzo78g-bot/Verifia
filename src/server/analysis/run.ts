import "server-only";
import { analyze, type EngineDeps } from "@/engine";
import { aiAnalyze, isAiConfigured } from "@/engine/llm/analyze";
import { checkDomainAge, checkKnownIndicators, checkMailServer, checkPage, checkWebRisk, type KnownIndicatorLookup } from "@/engine/checks/external";
import { registrableDomain } from "@/engine/extractors/domains";
import type { AnalysisInput, CheckResult, Report } from "@/engine/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeIndicator, sha256 } from "@/lib/hash";
import { extractEntities } from "@/engine/extractors/entities";

/** Recherche dans la base d'indicateurs validés par la modération (si Supabase est configuré). */
function knownIndicatorLookup(): KnownIndicatorLookup | undefined {
  const admin = createAdminClient();
  if (!admin) return undefined;
  return async ({ domains, phoneHashes, ibanHashes }) => {
    const values = [...domains, ...phoneHashes, ...ibanHashes];
    if (values.length === 0) return [];
    const { data, error } = await admin.from("known_indicators").select("kind, value").in("value", values).not("validated_at", "is", null);
    if (error) throw error;
    return (data ?? []).map((row) => (row.kind === "domain" || row.kind === "url" ? row.value : `${row.kind} (masqué)`));
  };
}

export async function runAnalysis(input: AnalysisInput): Promise<Report> {
  const entities = extractEntities(input.text ?? "", input.url);
  const lookupFn = knownIndicatorLookup();

  const deps: EngineDeps = {
    ai: isAiConfigured() ? (text, locale) => aiAnalyze(text, locale) : undefined,
    checks: async ({ domains, urls }) => {
      const regs = [...new Set(domains.map(registrableDomain))].slice(0, 3);
      const tasks: Promise<CheckResult>[] = [];
      for (const d of regs) tasks.push(checkDomainAge(d), checkMailServer(d));
      const firstUrl = input.url ?? urls[0];
      if (firstUrl) {
        tasks.push(checkWebRisk(/^https?:\/\//i.test(firstUrl) ? firstUrl : `http://${firstUrl}`));
        tasks.push(checkPage(firstUrl));
      }
      tasks.push(
        checkKnownIndicators(
          {
            domains: regs,
            phoneHashes: entities.phones.map((p) => sha256(normalizeIndicator(p))),
            ibanHashes: entities.ibans.map((i) => sha256(normalizeIndicator(i))),
          },
          lookupFn,
        ),
      );
      return mergeChecks(await Promise.all(tasks));
    },
  };
  return analyze(input, deps);
}

/** Fusionne les résultats d'un même contrôle sur plusieurs domaines (le « pire » statut ok gagne). */
function mergeChecks(results: CheckResult[]): CheckResult[] {
  const byCode = new Map<string, CheckResult>();
  for (const r of results) {
    const current = byCode.get(r.code);
    if (!current) byCode.set(r.code, { ...r, signals: [...(r.signals ?? [])] });
    else {
      if (r.status === "ok") current.status = "ok";
      current.signals = [...(current.signals ?? []), ...(r.signals ?? [])];
      current.facts = { ...current.facts, ...r.facts };
    }
  }
  return [...byCode.values()];
}
