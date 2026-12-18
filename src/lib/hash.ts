import { createHash } from "node:crypto";

export function sha256(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Normalise un numéro ou un IBAN avant hachage, pour comparer avec la base. */
export function normalizeIndicator(value: string): string {
  return value.replace(/[\s.\-()]/g, "").replace(/^0033/, "+33").replace(/^0(?=\d{9}$)/, "+33").toUpperCase();
}
