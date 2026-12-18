import { isLocale, type Locale } from "@/i18n/config";

/**
 * N'accepte qu'un chemin interne au site (évite les redirections vers un site
 * pirate via ?next=https://...). Sinon renvoie la page par défaut.
 */
export function safeNext(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  // Seule exception hors langue : l'acceptation d'une invitation d'équipe.
  if (value.startsWith("/api/org/invitations/accept?")) return value;
  const first = value.split("/")[1] ?? "";
  if (!isLocale(first)) return fallback;
  return value;
}

export function localeFrom(value: unknown): Locale {
  return typeof value === "string" && isLocale(value) ? value : "fr";
}
