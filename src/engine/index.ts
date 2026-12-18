import { ENGINE_VERSION } from "./catalog";
import { detectEntitySignals, detectTextSignals } from "./detectors/detect";
import { extractEntities } from "./extractors/entities";
import { computeConfidence, computeScore, dedupe, inferCategory, levelOf, weigh, type RawSignal } from "./scoring/score";
import { recommend } from "./report/recommendations";
import type { AnalysisInput, CategoryCode, CheckResult, Limitation, Report, Signal } from "./types";

export const MIN_TEXT_LENGTH = 20;

/**
 * Les dépendances externes sont injectées : le moteur reste testable hors
 * ligne, et chaque service absent est signalé comme limite de l'analyse.
 */
export type EngineDeps = {
  ai?: (text: string, locale: AnalysisInput["locale"]) => Promise<{
    signals: RawSignal[];
    category: CategoryCode | null;
    looksLegitimate: boolean;
    summary: string;
    usage: { inputTokens: number; outputTokens: number };
  }>;
  checks?: (ctx: { domains: string[]; urls: string[] }) => Promise<CheckResult[]>;
};

export async function analyze(input: AnalysisInput, deps: EngineDeps = {}): Promise<Report> {
  const text = (input.text ?? "").trim();
  const url = input.url?.trim();
  const entities = extractEntities(text, url);
  const limitations: Limitation[] = [];
  if (input.textOrigin === "image") limitations.push("imageText");
  if (input.textOrigin === "pdf") limitations.push("pdfText");

  const base = {
    entities,
    engineVersion: ENGINE_VERSION,
    checks: [] as CheckResult[],
    suspicious: [] as Signal[],
    reassuring: [] as Signal[],
    aiSummary: null,
    usage: { inputTokens: 0, outputTokens: 0 },
  };

  if (!url && text.length < MIN_TEXT_LENGTH) {
    return {
      ...base,
      status: "insufficient",
      score: null,
      level: null,
      confidence: 0,
      category: null,
      limitations: [...limitations, "shortText"],
      recommendations: ["addMoreContext", "askSomeone"],
      insufficientReason: text.length === 0 ? "noContent" : "tooShort",
    };
  }

  const raw: RawSignal[] = [...detectTextSignals(text), ...detectEntitySignals(entities)];

  // Vérifications externes et IA en parallèle.
  const [checks, ai] = await Promise.all([
    deps.checks && entities.domains.length > 0
      ? deps.checks({ domains: entities.domains, urls: entities.urls }).catch(() => [] as CheckResult[])
      : Promise.resolve([] as CheckResult[]),
    deps.ai && text.length >= MIN_TEXT_LENGTH
      ? deps.ai(text, input.locale).catch(() => "failed" as const)
      : Promise.resolve(null),
  ]);

  for (const c of checks) raw.push(...(c.signals ?? []));
  if (ai && ai !== "failed") raw.push(...ai.signals);

  if (!deps.ai) limitations.push("noAi");
  else if (ai === "failed") limitations.push("aiFailed");
  if (entities.domains.length > 0) {
    const status = (code: string) => checks.find((c) => c.code === code)?.status;
    if (status("webRisk") !== "ok") limitations.push("noReputation");
    if (status("domainAge") !== "ok" && status("domainAge") !== "not_applicable") limitations.push("noDomainAge");
    if (status("knownIndicators") !== "ok") limitations.push("noKnownScamDb");
    if (status("pageInspection") !== "ok") limitations.push("noPageInspection");
  }

  const signals = dedupe(raw)
    .map(weigh)
    .filter((s): s is Signal => s !== null);

  // Les règles ne voient rien mais l'IA juge le contenu normal : léger apaisement.
  const aiOk = ai && ai !== "failed" ? ai : null;
  const suspiciousObserved = signals.some((s) => s.polarity === "suspicious" && s.source !== "ai_hypothesis" && s.weight >= 0.2);
  if (aiOk?.looksLegitimate && !suspiciousObserved && !signals.some((s) => s.code === "noActionRequested")) {
    const s = weigh({ code: "noActionRequested", polarity: "reassuring", source: "ai_hypothesis" });
    if (s) signals.push(s);
  }

  const score = computeScore(signals);
  const level = levelOf(score);
  const aiAgrees = aiOk ? aiOk.looksLegitimate === (score <= 30) : null;
  const confidence = computeConfidence({ textLength: text.length + (url?.length ?? 0), signals, checks, aiUsed: Boolean(aiOk), aiAgrees });
  const category = inferCategory(signals, aiOk?.category ?? null);
  const suspicious = signals.filter((s) => s.polarity === "suspicious").sort((a, b) => b.weight - a.weight);
  const reassuring = signals.filter((s) => s.polarity === "reassuring");

  return {
    ...base,
    status: "completed",
    score,
    level,
    confidence,
    category,
    suspicious,
    reassuring,
    checks,
    limitations,
    recommendations: recommend(level, category, suspicious, entities.urls.length > 0),
    aiSummary: aiOk?.summary ?? null,
    usage: aiOk?.usage ?? base.usage,
  };
}
