import type { CheckResult } from "../types";
import { isIpAddress, isOfficialDomain, registrableDomain } from "../extractors/domains";
import { safeFetch, BlockedUrlError } from "./safe-fetch";

/**
 * Vérifications externes. Chacune renvoie « unavailable » quand le service
 * n'est pas configuré ou ne répond pas : on ne fabrique jamais de résultat.
 * Les services appelés ont des adresses fixes ; le domaine analysé n'est passé
 * qu'en paramètre encodé, jamais comme adresse à contacter (sauf l'inspection
 * de page, protégée contre le SSRF et désactivée par défaut).
 */

const TIMEOUT = 5000;

async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT), cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Âge du domaine via RDAP (registre officiel, gratuit). */
export async function checkDomainAge(domain: string, now = new Date()): Promise<CheckResult> {
  const code = "domainAge";
  if (isIpAddress(domain) || isOfficialDomain(domain)) return { code, status: "not_applicable" };
  const reg = registrableDomain(domain);
  try {
    const data = (await getJson(`https://rdap.org/domain/${encodeURIComponent(reg)}`, {
      headers: { accept: "application/rdap+json" },
    })) as { events?: { eventAction: string; eventDate: string }[] } | null;
    if (data === null) {
      return { code, status: "ok", facts: { domain: reg, exists: false }, signals: [{ code: "domainDoesNotExist", polarity: "suspicious", source: "verified", evidence: reg }] };
    }
    const created = data.events?.find((e) => e.eventAction === "registration")?.eventDate;
    if (!created) return { code, status: "ok", facts: { domain: reg, createdAt: null } };
    const days = Math.floor((now.getTime() - new Date(created).getTime()) / 86_400_000);
    const signals: CheckResult["signals"] = [];
    if (days < 30) signals.push({ code: "veryRecentDomain", polarity: "suspicious", source: "verified", evidence: `${reg} : ${days} j` });
    else if (days < 180) signals.push({ code: "recentDomain", polarity: "suspicious", source: "verified", evidence: `${reg} : ${days} j` });
    else if (days > 5 * 365) signals.push({ code: "oldDomain", polarity: "reassuring", source: "verified", evidence: `${reg} : ${Math.floor(days / 365)} ans` });
    return { code, status: "ok", facts: { domain: reg, createdAt: created.slice(0, 10), ageDays: days }, signals };
  } catch {
    return { code, status: "failed", facts: { domain: reg } };
  }
}

/** Serveur de messagerie (MX) via DNS sur HTTPS. */
export async function checkMailServer(domain: string): Promise<CheckResult> {
  const code = "mailServer";
  if (isIpAddress(domain) || isOfficialDomain(domain)) return { code, status: "not_applicable" };
  const reg = registrableDomain(domain);
  try {
    const data = (await getJson(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(reg)}&type=MX`, {
      headers: { accept: "application/dns-json" },
    })) as { Status: number; Answer?: unknown[] } | null;
    if (!data) return { code, status: "failed" };
    const hasMx = (data.Answer?.length ?? 0) > 0;
    return {
      code,
      status: "ok",
      facts: { domain: reg, hasMx },
      signals: data.Status === 3 ? [{ code: "domainDoesNotExist", polarity: "suspicious", source: "verified", evidence: reg }] : hasMx ? [] : [{ code: "noMailServer", polarity: "suspicious", source: "verified", evidence: reg }],
    };
  } catch {
    return { code, status: "failed", facts: { domain: reg } };
  }
}

/** Google Web Risk (usage commercial autorisé). Indisponible sans clé. */
export async function checkWebRisk(url: string, apiKey = process.env.GOOGLE_WEB_RISK_API_KEY): Promise<CheckResult> {
  const code = "webRisk";
  if (!apiKey) return { code, status: "unavailable" };
  const params = new URLSearchParams({ uri: url, key: apiKey });
  for (const t of ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"]) params.append("threatTypes", t);
  try {
    const data = (await getJson(`https://webrisk.googleapis.com/v1/uris:search?${params}`)) as { threat?: { threatTypes: string[] } } | null;
    const threats = data?.threat?.threatTypes ?? [];
    return {
      code,
      status: "ok",
      facts: { url, flagged: threats.length > 0, threats: threats.join(", ") || null },
      signals: threats.length ? [{ code: "flaggedByWebRisk", polarity: "suspicious", source: "verified", evidence: `${url} (${threats.join(", ")})` }] : [],
    };
  } catch {
    return { code, status: "failed" };
  }
}

/** Indicateurs connus (base Verifia, alimentée par la modération). */
export type KnownIndicatorLookup = (values: { domains: string[]; phoneHashes: string[]; ibanHashes: string[] }) => Promise<string[]>;

export async function checkKnownIndicators(
  values: { domains: string[]; phoneHashes: string[]; ibanHashes: string[] },
  lookupFn?: KnownIndicatorLookup,
): Promise<CheckResult> {
  const code = "knownIndicators";
  if (!lookupFn) return { code, status: "unavailable" };
  try {
    const hits = await lookupFn(values);
    return {
      code,
      status: "ok",
      facts: { matches: hits.length },
      signals: hits.length ? [{ code: "knownScamIndicator", polarity: "suspicious", source: "verified", evidence: hits.join(", ") }] : [],
    };
  } catch {
    return { code, status: "failed" };
  }
}

/** Inspection de la page (redirections). Désactivée sauf PAGE_INSPECTION=on. */
export async function checkPage(url: string, enabled = process.env.PAGE_INSPECTION === "on"): Promise<CheckResult> {
  const code = "pageInspection";
  if (!enabled) return { code, status: "unavailable" };
  try {
    const res = await safeFetch(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    const startHost = registrableDomain(new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname);
    const endHost = registrableDomain(new URL(res.finalUrl).hostname);
    const signals: CheckResult["signals"] = [];
    if (startHost !== endHost) signals.push({ code: "redirectsElsewhere", polarity: "suspicious", source: "verified", evidence: `${startHost} → ${endHost}` });
    return { code, status: "ok", facts: { finalUrl: res.finalUrl, httpStatus: res.status, redirects: res.redirects.length }, signals };
  } catch (err) {
    return { code, status: err instanceof BlockedUrlError ? "not_applicable" : "failed" };
  }
}
