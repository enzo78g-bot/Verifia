import type { Entities } from "../types";

/** Met en minuscules et retire les accents, pour comparer les formulations. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`]/g, "'")
    .toLowerCase();
}

// Liens avec schéma, ou noms de domaine nus suivis d'un chemin (fréquents dans les SMS).
const URL_WITH_SCHEME = /\bhttps?:\/\/[^\s<>"'()]+/gi;
const BARE_DOMAIN =
  /(?:^|[^@\w.-])((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59}))(\/[^\s<>"'()]*)?/gi;
const EMAIL = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}\b/gi;
// Numéros français (06 12 34 56 78, +33 6 12 34 56 78, 0 805 805 817…).
const PHONE = /(?:(?:\+|00)33[\s.-]?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b|\b0\s?8\d{2}(?:[\s.-]?\d{3}){2}\b/g;
const IBAN = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,4})?\b/g;
const AMOUNT = /(?:\d{1,3}(?:[\s.]\d{3})*|\d+)(?:[.,]\d{1,2})?\s?(?:€|eur(?:os?)?\b)|€\s?\d+(?:[.,]\d{1,2})?|\$\s?\d+(?:[.,]\d{1,2})?/gi;

// Extensions de fichiers ou abréviations qui ressemblent à des domaines.
const NOT_DOMAINS = /\.(?:png|jpe?g|gif|pdf|docx?|xlsx?|zip|exe|html?|php|js|css|txt)$/i;
const KNOWN_TLDS = new Set(
  (
    "com net org info biz fr be ch lu ca uk de es it nl pt eu io co me tv cc ly gl gd to app dev page site online shop store " +
    "top xyz icu click live link vip buzz cyou rest work support help services club life world today space website tech " +
    "pro mobi asia us ru cn in br pl ro tk ml ga cf gq gouv cloud digital network email center agency xin bond sbs cfd"
  ).split(" "),
);

function cleanUrl(raw: string): string {
  return raw.replace(/[.,;:!?)\]}»]+$/, "");
}

export function hostnameOf(url: string): string | null {
  try {
    const withScheme = /^https?:\/\//i.test(url) ? url : `http://${url}`;
    const host = new URL(withScheme).hostname.toLowerCase().replace(/\.$/, "");
    return host || null;
  } catch {
    return null;
  }
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

export function extractEntities(text: string, extraUrl?: string): Entities {
  const urls: string[] = [];
  const withoutSchemeUrls = text.replace(URL_WITH_SCHEME, (match) => {
    urls.push(cleanUrl(match));
    return " ";
  });
  const emails = unique((text.match(EMAIL) ?? []).map((e) => e.toLowerCase()));
  const withoutEmails = withoutSchemeUrls.replace(EMAIL, " ");

  for (const match of withoutEmails.matchAll(BARE_DOMAIN)) {
    const host = match[1].toLowerCase();
    const tld = host.split(".").pop() ?? "";
    if (NOT_DOMAINS.test(host)) continue;
    if (!KNOWN_TLDS.has(tld) && !tld.startsWith("xn--")) continue;
    urls.push(cleanUrl(match[1] + (match[2] ?? "")));
  }
  if (extraUrl) urls.unshift(extraUrl.trim());

  const domains = unique(urls.map(hostnameOf).filter((h): h is string => !!h));
  const phones = unique((text.match(PHONE) ?? []).map((p) => p.replace(/[\s.-]/g, "")));
  const ibans = unique(
    (text.match(IBAN) ?? []).map((i) => i.replace(/\s/g, "")).filter((i) => i.length >= 15 && /\d{6,}/.test(i)),
  );
  const amounts = unique((text.match(AMOUNT) ?? []).map((a) => a.trim()));

  return { urls: unique(urls), domains, emails, phones, ibans, amounts };
}
