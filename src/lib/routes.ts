import type { Locale } from "@/i18n/config";

/** Toutes les adresses du site, au même endroit. */
export const routes = {
  home: "",
  check: "/check",
  howItWorks: "/how-it-works",
  prevention: "/prevention",
  pricing: "/pricing",
  faq: "/faq",
  contact: "/contact",
  login: "/login",
  signup: "/signup",
  notice: "/legal-notice",
  privacy: "/privacy",
  terms: "/terms",
  developers: "/developers",
  community: "/community",
} as const;

export type RouteKey = keyof typeof routes;

export function href(locale: Locale, key: RouteKey): string {
  return `/${locale}${routes[key]}`;
}
