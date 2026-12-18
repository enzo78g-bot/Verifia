import { RULES } from "./rules";
import type { Entities, Signal } from "../types";
import { SIGNALS, type SignalCode } from "../catalog";
import {
  brandInUnofficialDomain,
  isIpAddress,
  isOfficialDomain,
  lookalikeOf,
  registrableDomain,
  RISKY_TLDS,
  URL_SHORTENERS,
} from "../extractors/domains";

type RawSignal = Omit<Signal, "weight">;

/**
 * Normalise caractère par caractère (minuscules, sans accent) en gardant la même
 * longueur, pour pouvoir citer l'extrait exact du texte d'origine.
 */
export function normalizeKeepLength(text: string): string {
  let out = "";
  for (const ch of text) {
    const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const lower = (base || ch).toLowerCase();
    const mapped = ch === "’" || ch === "‘" ? "'" : lower.length === ch.length ? lower : ch;
    out += mapped;
  }
  return out;
}

export function detectTextSignals(text: string): RawSignal[] {
  const normalized = normalizeKeepLength(text);
  const found = new Map<SignalCode, RawSignal>();
  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      const match = pattern.exec(normalized);
      if (match) {
        const evidence = text.slice(match.index, match.index + match[0].length).trim();
        found.set(rule.code, { code: rule.code, polarity: "suspicious", source: "observed", evidence });
        break;
      }
    }
  }
  return [...found.values()];
}

export function detectEntitySignals(entities: Entities): RawSignal[] {
  const out: RawSignal[] = [];
  const add = (code: SignalCode, evidence: string) => {
    if (!out.some((s) => s.code === code)) out.push({ code, polarity: SIGNALS[code].polarity, source: "observed", evidence });
  };

  for (const url of entities.urls) {
    const lower = url.toLowerCase();
    let host: string | null = null;
    try {
      host = new URL(/^https?:\/\//i.test(url) ? url : `http://${url}`).hostname;
    } catch {
      continue;
    }
    const reg = registrableDomain(host);
    if (URL_SHORTENERS.has(reg) || URL_SHORTENERS.has(host)) add("shortenedLink", url);
    if (isIpAddress(host)) add("ipAddressLink", url);
    if (host.split(".").some((part) => part.startsWith("xn--"))) add("punycodeDomain", host);
    if (/^https?:\/\/[^/]*@/i.test(lower)) add("credentialsInUrl", url);
    if (lower.startsWith("http://") && !isOfficialDomain(host)) add("insecureLink", url);
    if (isOfficialDomain(host)) continue;

    add("link", url);
    const tld = host.split(".").pop() ?? "";
    if (RISKY_TLDS.has(tld)) add("riskyTld", host);
    if ((reg.split(".")[0].match(/-/g) ?? []).length >= 2) add("manyHyphensDomain", host);
    // Mots d'appât dans un domaine non officiel (relivraison, remboursement, securite…).
    if (/(colis|livraison|suivi|tracking|parcel|delivery|remboursement|refund|securite|secure|verification|verify|validation|compte|account|login|connexion|paiement|payment|amende|douane|renouvellement|renew|support|assistance)/.test(reg.split(".")[0])) add("keywordDomain", host);
    const lookalike = lookalikeOf(host);
    if (lookalike) add("lookalikeDomain", `${host} ≈ ${lookalike}`);
    else {
      const brand = brandInUnofficialDomain(host);
      if (brand) add("brandInUnofficialDomain", `${host} (${brand})`);
    }
  }

  for (const phone of entities.phones) {
    // Numéros surtaxés français (089x).
    if (/^(?:\+33|0033|0)89/.test(phone.replace(/[\s.-]/g, ""))) add("premiumRateNumber", phone);
  }

  // Rassurant : tous les liens mènent vers des domaines officiels connus.
  if (entities.domains.length > 0 && entities.domains.every((d) => isOfficialDomain(d))) {
    out.push({ code: "officialDomainOnly", polarity: "reassuring", source: "observed", evidence: entities.domains.join(", ") });
  }
  return out;
}
