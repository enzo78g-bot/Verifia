import { describe, expect, it } from "vitest";
import fr from "../../messages/fr.json";
import en from "../../messages/en.json";

/** Liste les chemins de toutes les clés d'un objet de traduction. */
function shape(value: unknown, path = ""): string[] {
  if (Array.isArray(value)) return [`${path}[${value.length}]`, ...value.flatMap((v, i) => shape(v, `${path}[${i}]`))];
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([k, v]) => shape(v, path ? `${path}.${k}` : k));
  return [path];
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("traductions", () => {
  it("l'anglais a exactement les mêmes clés que le français", () => {
    expect(shape(en).sort()).toEqual(shape(fr).sort());
  });

  it("aucun texte n'est vide", () => {
    for (const dict of [fr, en]) for (const s of strings(dict)) expect(s.trim()).not.toBe("");
  });
});

import { SIGNALS } from "@/engine/catalog";
import { recommend } from "@/engine/report/recommendations";

describe("textes du résultat", () => {
  it("chaque indice du catalogue a un libellé en français et en anglais", () => {
    for (const code of Object.keys(SIGNALS)) {
      expect(fr.result.signals).toHaveProperty(code);
      expect(en.result.signals).toHaveProperty(code);
    }
  });
  it("chaque recommandation possible a un texte", () => {
    const all = new Set<string>(["addMoreContext"]);
    const fakeSignals = Object.keys(SIGNALS).map((code) => ({ code, polarity: "suspicious" as const, source: "observed" as const, weight: 0.5 }));
    for (const level of ["low", "moderate", "high"] as const)
      for (const cat of [null, "marketplace", "housing"] as const)
        for (const links of [true, false]) recommend(level, cat, fakeSignals, links).forEach((r) => all.add(r));
    for (const r of all) {
      expect(fr.result.reco).toHaveProperty(r);
      expect(en.result.reco).toHaveProperty(r);
    }
  });
});
