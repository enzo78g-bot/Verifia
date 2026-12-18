import type { CategoryCode } from "./types";

/**
 * Catalogue fermé des indices. Chaque indice a un poids entre 0 et 1, choisi
 * puis ajusté avec le jeu de tests (tests/engine). L'IA ne peut citer que des
 * codes de ce catalogue : elle ne peut pas inventer d'indice ni de poids.
 *
 * Repères : 0,15 = indice faible, 0,3 = indice net, 0,5+ = indice fort.
 */
export type SignalDefinition = {
  weight: number;
  polarity: "suspicious" | "reassuring";
  /** Catégories que cet indice suggère, pour deviner le type d'arnaque. */
  categories?: CategoryCode[];
  /** Score minimum imposé quand l'indice est vérifié (preuve forte). */
  floor?: number;
  /** L'IA peut-elle proposer cet indice ? */
  aiAllowed?: boolean;
};

export const SIGNALS = {
  // --- Pression et manipulation
  urgency: { weight: 0.22, polarity: "suspicious", aiAllowed: true },
  threat: { weight: 0.25, polarity: "suspicious", aiAllowed: true },
  tooGoodToBeTrue: { weight: 0.3, polarity: "suspicious", aiAllowed: true, categories: ["contest", "investment", "housing"] },
  secrecy: { weight: 0.2, polarity: "suspicious", aiAllowed: true },
  genericGreeting: { weight: 0.08, polarity: "suspicious", aiAllowed: true, categories: ["phishing"] },
  emotionalHook: { weight: 0.2, polarity: "suspicious", aiAllowed: true, categories: ["romance"] },

  // --- Prétextes typiques
  parcelPretext: { weight: 0.3, polarity: "suspicious", aiAllowed: true, categories: ["sms"] },
  smallFee: { weight: 0.35, polarity: "suspicious", aiAllowed: true, categories: ["sms"] },
  governmentPretext: { weight: 0.2, polarity: "suspicious", aiAllowed: true, categories: ["sms", "phishing"] },
  bankPretext: { weight: 0.3, polarity: "suspicious", aiAllowed: true, categories: ["bank"] },
  prizePretext: { weight: 0.4, polarity: "suspicious", aiAllowed: true, categories: ["contest"] },
  investmentPromise: { weight: 0.5, polarity: "suspicious", aiAllowed: true, categories: ["investment"] },
  marketplacePretext: { weight: 0.25, polarity: "suspicious", aiAllowed: true, categories: ["marketplace"] },
  housingPretext: { weight: 0.3, polarity: "suspicious", aiAllowed: true, categories: ["housing", "holiday"] },
  noVisit: { weight: 0.35, polarity: "suspicious", aiAllowed: true, categories: ["housing"] },
  techSupportPretext: { weight: 0.3, polarity: "suspicious", aiAllowed: true, categories: ["phone"] },
  newNumberPretext: { weight: 0.45, polarity: "suspicious", aiAllowed: true, categories: ["romance"] },
  moneyRequest: { weight: 0.3, polarity: "suspicious", aiAllowed: true },
  easyMoney: { weight: 0.4, polarity: "suspicious", aiAllowed: true, categories: ["investment"] },
  fakePaymentConfirmation: { weight: 0.45, polarity: "suspicious", aiAllowed: true, categories: ["marketplace"] },
  actionRequest: { weight: 0.2, polarity: "suspicious", aiAllowed: true },
  identityRequest: { weight: 0.35, polarity: "suspicious", aiAllowed: true, categories: ["identity"] },
  invoiceChange: { weight: 0.55, polarity: "suspicious", aiAllowed: true, categories: ["documents"] },

  // --- Demandes dangereuses
  credentialsRequest: { weight: 0.45, polarity: "suspicious", aiAllowed: true, categories: ["phishing", "bank"] },
  codeRequest: { weight: 0.55, polarity: "suspicious", aiAllowed: true, categories: ["bank", "marketplace"] },
  cardRequest: { weight: 0.45, polarity: "suspicious", aiAllowed: true, categories: ["phishing"] },
  unusualPayment: { weight: 0.45, polarity: "suspicious", aiAllowed: true, categories: ["marketplace", "housing"] },
  offPlatform: { weight: 0.3, polarity: "suspicious", aiAllowed: true, categories: ["marketplace"] },
  callbackNumber: { weight: 0.2, polarity: "suspicious", aiAllowed: true, categories: ["bank", "phone"] },
  remoteAccess: { weight: 0.5, polarity: "suspicious", aiAllowed: true, categories: ["phone"] },
  transferToSafeAccount: { weight: 0.6, polarity: "suspicious", aiAllowed: true, categories: ["bank"] },

  // --- Liens et domaines
  link: { weight: 0.08, polarity: "suspicious" },
  shortenedLink: { weight: 0.3, polarity: "suspicious" },
  ipAddressLink: { weight: 0.4, polarity: "suspicious" },
  punycodeDomain: { weight: 0.35, polarity: "suspicious" },
  riskyTld: { weight: 0.2, polarity: "suspicious" },
  lookalikeDomain: { weight: 0.5, polarity: "suspicious", categories: ["fakeSite", "phishing"] },
  brandInUnofficialDomain: { weight: 0.5, polarity: "suspicious", categories: ["fakeSite"] },
  keywordDomain: { weight: 0.25, polarity: "suspicious", categories: ["fakeSite", "phishing"] },
  manyHyphensDomain: { weight: 0.12, polarity: "suspicious" },
  credentialsInUrl: { weight: 0.4, polarity: "suspicious" },
  insecureLink: { weight: 0.1, polarity: "suspicious" },
  premiumRateNumber: { weight: 0.35, polarity: "suspicious", categories: ["phone"] },

  // --- Vérifications externes
  recentDomain: { weight: 0.35, polarity: "suspicious", categories: ["fakeSite"] },
  veryRecentDomain: { weight: 0.5, polarity: "suspicious", categories: ["fakeSite"] },
  noMailServer: { weight: 0.08, polarity: "suspicious" },
  domainDoesNotExist: { weight: 0.15, polarity: "suspicious" },
  recentCertificate: { weight: 0.15, polarity: "suspicious" },
  redirectsElsewhere: { weight: 0.15, polarity: "suspicious" },
  flaggedByWebRisk: { weight: 0.9, polarity: "suspicious", floor: 85 },
  knownScamIndicator: { weight: 0.8, polarity: "suspicious", floor: 80 },

  // --- Manipulation de l'outil
  promptInjection: { weight: 0.5, polarity: "suspicious" },

  // --- Éléments rassurants (prudents : l'absence de preuve n'est pas une preuve)
  officialDomainOnly: { weight: 0.35, polarity: "reassuring" },
  oldDomain: { weight: 0.15, polarity: "reassuring" },
  noActionRequested: { weight: 0.1, polarity: "reassuring", aiAllowed: true },
} as const satisfies Record<string, SignalDefinition>;

export type SignalCode = keyof typeof SIGNALS;

export const AI_SIGNAL_CODES = (Object.keys(SIGNALS) as SignalCode[]).filter(
  (code) => (SIGNALS[code] as SignalDefinition).aiAllowed,
);

/** Une hypothèse de l'IA compte pour moitié de son poids. */
export const SOURCE_FACTOR = { observed: 1, verified: 1, ai_hypothesis: 0.5 } as const;

export const ENGINE_VERSION = "2026.12.18-1";
