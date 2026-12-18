import { SIGNALS, SOURCE_FACTOR, type SignalCode, type SignalDefinition } from "../catalog";
import type { CategoryCode, CheckResult, RiskLevel, Signal } from "../types";

/**
 * Calcul du score : formule documentée, jamais choisie par l'IA.
 *
 *   suspicion = 1 − Π (1 − wᵢ × sourceᵢ)        (indices suspects, « OU bruité »)
 *   apaisement = Π (1 − rⱼ × sourceⱼ)           (indices rassurants)
 *   score = round(100 × suspicion × apaisement)
 *
 * Puis on applique les planchers des preuves fortes (ex. lien signalé par
 * Google Web Risk : score ≥ 85). Les planchers ne s'appliquent qu'aux indices
 * vérifiés, jamais aux hypothèses de l'IA.
 */
export type RawSignal = Omit<Signal, "weight">;

export function weigh(signal: RawSignal): Signal | null {
  const def = SIGNALS[signal.code as SignalCode] as SignalDefinition | undefined;
  if (!def) return null;
  return { ...signal, polarity: def.polarity, weight: round3(def.weight * SOURCE_FACTOR[signal.source]) };
}

/** Garde un seul exemplaire de chaque indice : la source la plus sûre gagne. */
export function dedupe(signals: RawSignal[]): RawSignal[] {
  const rank = { verified: 3, observed: 2, ai_hypothesis: 1 } as const;
  const byCode = new Map<string, RawSignal>();
  for (const s of signals) {
    const current = byCode.get(s.code);
    if (!current || rank[s.source] > rank[current.source]) byCode.set(s.code, s);
  }
  return [...byCode.values()];
}

export function computeScore(signals: Signal[]): number {
  let notSuspicious = 1;
  let calming = 1;
  let floor = 0;
  for (const s of signals) {
    if (s.polarity === "suspicious") {
      notSuspicious *= 1 - s.weight;
      const def = SIGNALS[s.code as SignalCode] as SignalDefinition;
      if (def.floor && s.source === "verified") floor = Math.max(floor, def.floor);
    } else {
      calming *= 1 - s.weight;
    }
  }
  const raw = Math.round(100 * (1 - notSuspicious) * calming);
  return Math.min(100, Math.max(raw, floor));
}

export function levelOf(score: number): RiskLevel {
  if (score <= 30) return "low";
  if (score <= 69) return "moderate";
  return "high";
}

/**
 * Indice de confiance (0 à 100) : il mesure la solidité de l'analyse, pas la
 * probabilité de fraude. Il monte avec la quantité de contenu, le nombre de
 * vérifications réellement faites et l'accord entre les règles et l'IA.
 */
export function computeConfidence(args: {
  textLength: number;
  signals: Signal[];
  checks: CheckResult[];
  aiUsed: boolean;
  aiAgrees: boolean | null;
}): number {
  let c = 30;
  c += Math.min(20, Math.floor(args.textLength / 40));
  const done = args.checks.filter((k) => k.status === "ok").length;
  const relevant = args.checks.filter((k) => k.status !== "not_applicable").length;
  if (relevant > 0) c += Math.round(20 * (done / relevant));
  const strong = args.signals.filter((s) => s.source !== "ai_hypothesis" && s.weight >= 0.3).length;
  c += Math.min(15, strong * 5);
  if (args.aiUsed) c += args.aiAgrees === false ? -10 : 10;
  if (args.signals.some((s) => s.source === "verified" && (SIGNALS[s.code as SignalCode] as SignalDefinition).floor)) c += 10;
  return Math.max(5, Math.min(95, c));
}

/** Catégorie la plus probable : somme des poids des indices qui la suggèrent. */
export function inferCategory(signals: Signal[], aiCategory: CategoryCode | null): CategoryCode | null {
  const totals = new Map<CategoryCode, number>();
  for (const s of signals) {
    if (s.polarity !== "suspicious") continue;
    const def = SIGNALS[s.code as SignalCode] as SignalDefinition;
    // Les prétextes décrivent le scénario : ils pèsent plus pour la catégorie.
    const boost = /Pretext$|Promise$|^noVisit$/.test(s.code) ? 3 : 1;
    for (const cat of def.categories ?? []) totals.set(cat, (totals.get(cat) ?? 0) + s.weight * boost);
  }
  if (aiCategory) totals.set(aiCategory, (totals.get(aiCategory) ?? 0) + 0.2);
  let best: CategoryCode | null = null;
  let max = 0;
  for (const [cat, total] of totals) {
    if (total > max) {
      best = cat;
      max = total;
    }
  }
  return max >= 0.2 ? best : null;
}

function round3(n: number) {
  return Math.round(n * 1000) / 1000;
}
