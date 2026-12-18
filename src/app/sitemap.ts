import type { MetadataRoute } from "next";
import { routes, type RouteKey } from "@/lib/routes";
import { locales } from "@/i18n/config";

const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const publicPages: RouteKey[] = ["home", "check", "howItWorks", "prevention", "community", "pricing", "faq", "contact", "developers", "notice", "privacy", "terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map((key) => ({
    url: `${base}/fr${routes[key]}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${routes[key]}`])) },
    changeFrequency: key === "community" ? "daily" : "monthly",
    priority: key === "home" ? 1 : 0.6,
  }));
}
