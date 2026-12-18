/**
 * Outils sur les noms de domaine : domaine principal, imitation de marques,
 * extensions à risque. Données de référence pour la France.
 */

// Suffixes en deux parties : le domaine principal de "a.b.gouv.fr" est "b.gouv.fr".
const MULTI_PART_SUFFIXES = new Set([
  "gouv.fr", "com.fr", "asso.fr", "co.uk", "org.uk", "ac.uk", "com.au", "co.jp", "com.br", "co.in", "com.es", "com.pl",
]);

export function registrableDomain(host: string): string {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const lastTwo = parts.slice(-2).join(".");
  return MULTI_PART_SUFFIXES.has(lastTwo) ? parts.slice(-3).join(".") : lastTwo;
}

/** Domaines officiels et le mot-clé de marque que les escrocs imitent. */
export const OFFICIAL_DOMAINS: Record<string, string> = {
  "ameli.fr": "ameli",
  "impots.gouv.fr": "impots",
  "service-public.fr": "service-public",
  "antai.gouv.fr": "antai",
  "moncompteformation.gouv.fr": "moncompteformation",
  "caf.fr": "caf",
  "france-travail.fr": "france-travail",
  "ants.gouv.fr": "ants",
  "laposte.fr": "laposte",
  "colissimo.fr": "colissimo",
  "chronopost.fr": "chronopost",
  "mondialrelay.fr": "mondialrelay",
  "dhl.com": "dhl",
  "ups.com": "ups",
  "leboncoin.fr": "leboncoin",
  "vinted.fr": "vinted",
  "vinted.com": "vinted",
  "paypal.com": "paypal",
  "amazon.fr": "amazon",
  "amazon.com": "amazon",
  "netflix.com": "netflix",
  "apple.com": "apple",
  "microsoft.com": "microsoft",
  "edf.fr": "edf",
  "engie.fr": "engie",
  "orange.fr": "orange",
  "sfr.fr": "sfr",
  "free.fr": "free",
  "bouyguestelecom.fr": "bouyguestelecom",
  "labanquepostale.fr": "labanquepostale",
  "credit-agricole.fr": "credit-agricole",
  "societegenerale.fr": "societegenerale",
  "mabanque.bnpparibas": "bnpparibas",
  "bnpparibas.com": "bnpparibas",
  "lcl.fr": "lcl",
  "boursorama.com": "boursorama",
  "boursobank.com": "boursobank",
  "cic.fr": "cic",
  "caisse-epargne.fr": "caisse-epargne",
  "creditmutuel.fr": "creditmutuel",
  "sncf-connect.com": "sncf",
  "airbnb.fr": "airbnb",
  "airbnb.com": "airbnb",
  "booking.com": "booking",
};

const OFFICIAL_SET = new Set(Object.keys(OFFICIAL_DOMAINS));
const BRANDS = [...new Set(Object.values(OFFICIAL_DOMAINS))];
// Marques trop courtes pour être cherchées seules dans un domaine (faux positifs).
const SHORT_BRANDS = new Set(["caf", "ants", "edf", "lcl", "cic", "ups", "dhl", "sfr", "free", "apple", "orange"]);

export function isOfficialDomain(host: string): boolean {
  const reg = registrableDomain(host);
  return OFFICIAL_SET.has(reg) || OFFICIAL_SET.has(host);
}

/** Remplace les caractères souvent utilisés pour imiter des lettres (0 → o, rn → m…). */
function deconfuse(label: string): string {
  return label.replace(/0/g, "o").replace(/1/g, "l").replace(/rn/g, "m").replace(/vv/g, "w").replace(/3/g, "e").replace(/5/g, "s");
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/**
 * Domaine qui ressemble à un domaine officiel sans l'être
 * (ex. "arneli.fr", "laposte-fr.com", "impots-gouv.info").
 */
export function lookalikeOf(host: string): string | null {
  if (isOfficialDomain(host)) return null;
  const reg = registrableDomain(host);
  const label = reg.split(".")[0];
  for (const [official, brand] of Object.entries(OFFICIAL_DOMAINS)) {
    const officialLabel = registrableDomain(official).split(".")[0];
    if (label === officialLabel) return official; // même nom, autre extension : ameli.info
    const distance = levenshtein(deconfuse(label), deconfuse(officialLabel));
    if (officialLabel.length >= 5 && distance > 0 && distance <= (officialLabel.length >= 9 ? 2 : 1)) return official;
    if (deconfuse(label) === deconfuse(brand) && label !== brand) return official;
    // Imitation cachée dans un domaine composé : « cronopost-online-info.com ».
    if (officialLabel.length >= 5) {
      for (const token of label.split("-")) {
        if (token.length < 4 || token === officialLabel) continue;
        const d = levenshtein(deconfuse(token), deconfuse(officialLabel));
        if (d > 0 && d <= (officialLabel.length >= 9 ? 2 : 1)) return official;
      }
    }
  }
  return null;
}

/** Marque officielle citée dans un domaine qui n'appartient pas à la marque (ex. "suivi-colissimo-livraison.com"). */
export function brandInUnofficialDomain(host: string): string | null {
  if (isOfficialDomain(host)) return null;
  const flat = host.replace(/[^a-z0-9-.]/g, "");
  for (const brand of BRANDS) {
    if (SHORT_BRANDS.has(brand)) {
      // Marque courte : seulement si elle forme un mot séparé (ameli-caf.info).
      if (new RegExp(`(^|[.-])${brand}([.-]|$)`).test(flat) && !flat.startsWith(`${brand}.`)) return brand;
      continue;
    }
    const compact = brand.replace(/-/g, "");
    if (flat.replace(/-/g, "").includes(compact)) return brand;
  }
  return null;
}

/** Extensions très utilisées par les sites de phishing (indice faible, jamais une preuve). */
export const RISKY_TLDS = new Set([
  "top", "xyz", "icu", "click", "live", "buzz", "cyou", "rest", "vip", "sbs", "cfd", "bond", "shop", "info", "online",
  "site", "support", "help", "tk", "ml", "ga", "cf", "gq", "link", "work", "xin", "lol", "mom",
]);

export const URL_SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "cutt.ly", "shorturl.at", "rb.gy",
  "t.ly", "tiny.cc", "s.id", "v.gd", "lnkd.in", "urlz.fr", "bref.fr", "short.io", "qrco.de",
]);

export function isIpAddress(host: string): boolean {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.startsWith("[") || host.includes(":");
}
