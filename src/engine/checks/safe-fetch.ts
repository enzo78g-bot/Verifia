import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Agent, request } from "undici";

/**
 * Récupération d'une page web protégée contre les attaques SSRF.
 * - seuls http et https, ports 80 et 443 ;
 * - chaque adresse IP résolue est contrôlée (pas de réseau privé, local,
 *   lien-local, multicast, métadonnées cloud…), y compris au moment de la
 *   connexion, pour empêcher le « DNS rebinding » ;
 * - les redirections sont suivies à la main (5 au plus) et revérifiées ;
 * - taille lue limitée à 2 Mo, délai total 8 secondes ;
 * - le contenu n'est jamais exécuté : on lit seulement du texte.
 */
export const FETCH_LIMITS = { maxBytes: 2 * 1024 * 1024, timeoutMs: 8000, maxRedirects: 5 };

export class BlockedUrlError extends Error {}

export function isPublicIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
    if (a === 169 && b === 254) return false; // lien-local, métadonnées cloud
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    if (a >= 224) return false; // multicast et réservé
    return true;
  }
  if (v === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::" || lower === "::1") return false;
    if (lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return false;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return false; // ULA
    if (lower.startsWith("ff")) return false;
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]);
    if (lower.startsWith("64:ff9b:") || lower.startsWith("2001:db8")) return false;
    return true;
  }
  return false;
}

export function assertFetchableUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BlockedUrlError("invalid");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedUrlError("protocol");
  if (url.username || url.password) throw new BlockedUrlError("credentials");
  if (url.port && url.port !== "80" && url.port !== "443") throw new BlockedUrlError("port");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new BlockedUrlError("host");
  }
  if (isIP(host) && !isPublicIp(host)) throw new BlockedUrlError("ip");
  return url;
}

/** Résolveur DNS qui refuse toute adresse non publique (appelé à chaque connexion). */
function guardedLookup(
  hostname: string,
  options: object,
  callback: (err: Error | null, address: string | { address: string; family: number }[], family?: number) => void,
) {
  lookup(hostname, { all: true })
    .then((addresses) => {
      const allowed = addresses.filter((a) => isPublicIp(a.address));
      if (allowed.length === 0 || allowed.length !== addresses.length) {
        callback(new BlockedUrlError("private-address"), []);
        return;
      }
      if ((options as { all?: boolean }).all) callback(null, allowed);
      else callback(null, allowed[0].address, allowed[0].family);
    })
    .catch((err: Error) => callback(err, []));
}

let agent: Agent | null = null;
function getAgent() {
  agent ??= new Agent({
    connect: { lookup: guardedLookup as never, timeout: FETCH_LIMITS.timeoutMs },
    headersTimeout: FETCH_LIMITS.timeoutMs,
    bodyTimeout: FETCH_LIMITS.timeoutMs,
  });
  return agent;
}

export type SafeFetchResult = {
  finalUrl: string;
  status: number;
  redirects: string[];
  contentType: string | null;
  body: string;
  truncated: boolean;
};

export async function safeFetch(rawUrl: string): Promise<SafeFetchResult> {
  const deadline = AbortSignal.timeout(FETCH_LIMITS.timeoutMs);
  let current = assertFetchableUrl(rawUrl);
  const redirects: string[] = [];

  for (let hop = 0; hop <= FETCH_LIMITS.maxRedirects; hop++) {
    const res = await request(current, {
      method: "GET",
      dispatcher: getAgent(),
      signal: deadline,
      headers: { "user-agent": "VerifiaBot/1.0 (+analyse anti-arnaque)", accept: "text/html,text/plain;q=0.9" },
    });

    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      await res.body.dump();
      const location = Array.isArray(res.headers.location) ? res.headers.location[0] : res.headers.location;
      current = assertFetchableUrl(new URL(location, current).toString());
      redirects.push(current.toString());
      continue;
    }

    const contentType = String(res.headers["content-type"] ?? "") || null;
    let body = "";
    let truncated = false;
    if (contentType && /text\/html|text\/plain|application\/xhtml/.test(contentType)) {
      let size = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of res.body) {
        size += chunk.length;
        if (size > FETCH_LIMITS.maxBytes) {
          truncated = true;
          break;
        }
        chunks.push(chunk as Buffer);
      }
      if (truncated) res.body.destroy();
      body = Buffer.concat(chunks).toString("utf8");
    } else {
      // On ne télécharge jamais les fichiers (exécutables, archives, etc.).
      res.body.destroy();
    }
    return { finalUrl: current.toString(), status: res.statusCode, redirects, contentType, body, truncated };
  }
  throw new BlockedUrlError("too-many-redirects");
}
