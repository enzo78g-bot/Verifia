import "server-only";

/**
 * Limitation de débit à fenêtre fixe.
 * - Upstash Redis (REST) si UPSTASH_REDIS_REST_URL et _TOKEN sont définis :
 *   partagé entre toutes les instances du serveur.
 * - Sinon, compteur en mémoire : il ne protège qu'une instance à la fois,
 *   suffisant en local, à remplacer par Upstash en production.
 */
const memory = new Map<string, { count: number; reset: number }>();

export type RateResult = { ok: boolean; remaining: number; resetSeconds: number };

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      const bucket = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
      const res = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify([
          ["INCR", bucket],
          ["EXPIRE", bucket, String(windowSeconds)],
        ]),
        signal: AbortSignal.timeout(2000),
        cache: "no-store",
      });
      const data = (await res.json()) as { result: number }[];
      const count = Number(data[0]?.result ?? 0);
      return { ok: count <= limit, remaining: Math.max(0, limit - count), resetSeconds: windowSeconds };
    } catch {
      // Redis injoignable : on retombe sur la mémoire plutôt que de tout bloquer.
    }
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.reset < now) {
    memory.set(key, { count: 1, reset: now + windowSeconds * 1000 });
    if (memory.size > 10_000) for (const [k, v] of memory) if (v.reset < now) memory.delete(k);
    return { ok: true, remaining: limit - 1, resetSeconds: windowSeconds };
  }
  entry.count++;
  return { ok: entry.count <= limit, remaining: Math.max(0, limit - entry.count), resetSeconds: Math.ceil((entry.reset - now) / 1000) };
}

/** Adresse IP du client (derrière le proxy de l'hébergeur), hachée avant usage. */
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
