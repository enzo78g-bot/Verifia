import { locale } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";
import type fr from "../../messages/fr.json";

// Le français est la référence : l'anglais doit avoir exactement la même forme
// (vérifié par tests/unit/messages.test.ts).
export type Dictionary = typeof fr;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  fr: () => import("../../messages/fr.json").then((m) => m.default),
  en: () => import("../../messages/en.json").then((m) => m.default),
};

/** Langue de la page en cours (lue depuis le segment /[locale]). */
export async function getLocale(): Promise<Locale> {
  const value = await locale();
  if (!isLocale(value)) notFound();
  return value;
}

/** Textes de la page en cours, dans sa langue. */
export async function getDictionary(): Promise<Dictionary> {
  return dictionaries[await getLocale()]();
}
