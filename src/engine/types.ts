/**
 * Types du moteur antifraude. Le moteur est du TypeScript pur : il ne dépend
 * ni de React, ni de Supabase, ni de Next.js, pour pouvoir être testé seul.
 */

export type Locale = "fr" | "en";

export const CATEGORY_CODES = [
  "sms",
  "phishing",
  "fakeSite",
  "marketplace",
  "housing",
  "bank",
  "holiday",
  "phone",
  "contest",
  "investment",
  "romance",
  "identity",
  "documents",
] as const;
export type CategoryCode = (typeof CATEGORY_CODES)[number];

/** D'où vient un indice : vu dans le contenu, confirmé par une source externe, ou supposé par l'IA. */
export type SignalSource = "observed" | "verified" | "ai_hypothesis";
export type Polarity = "suspicious" | "reassuring";

export type Signal = {
  code: string;
  polarity: Polarity;
  source: SignalSource;
  /** Poids effectif utilisé dans le score (après application de la source). */
  weight: number;
  /** Extrait exact du contenu ou donnée vérifiée qui justifie l'indice. */
  evidence?: string;
};

export type CheckStatus = "ok" | "unavailable" | "not_applicable" | "failed";

export type CheckResult = {
  code: string;
  status: CheckStatus;
  /** Faits vérifiés, en données brutes (affichées par l'interface). */
  facts?: Record<string, string | number | boolean | null>;
  /** Indices produits par la vérification. */
  signals?: Omit<Signal, "weight">[];
};

export type RiskLevel = "low" | "moderate" | "high";

export type AnalysisInput = {
  locale: Locale;
  /** Texte soumis, ou texte extrait d'un PDF ou d'une image. */
  text?: string;
  /** URL soumise directement. */
  url?: string;
  /** Origine du texte, pour expliquer les limites (ex. lecture d'image). */
  textOrigin?: "typed" | "pdf" | "image";
};

export type Entities = {
  urls: string[];
  domains: string[];
  emails: string[];
  phones: string[];
  ibans: string[];
  amounts: string[];
};

export type Limitation =
  | "noAi"
  | "aiFailed"
  | "noReputation"
  | "noDomainAge"
  | "noKnownScamDb"
  | "shortText"
  | "imageText"
  | "pdfText"
  | "noPageInspection";

export type Report = {
  status: "completed" | "insufficient";
  score: number | null;
  level: RiskLevel | null;
  confidence: number;
  category: CategoryCode | null;
  suspicious: Signal[];
  reassuring: Signal[];
  checks: CheckResult[];
  entities: Entities;
  limitations: Limitation[];
  recommendations: string[];
  /** Résumé rédigé par l'IA, présenté comme tel (null si IA indisponible). */
  aiSummary: string | null;
  insufficientReason?: "tooShort" | "noContent";
  engineVersion: string;
  usage: { inputTokens: number; outputTokens: number };
};
