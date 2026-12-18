import { describe, expect, it } from "vitest";
import { pickLocale } from "@/i18n/config";

describe("pickLocale", () => {
  it("prend le français par défaut", () => {
    expect(pickLocale(null)).toBe("fr");
    expect(pickLocale("de-DE,de;q=0.9")).toBe("fr");
  });
  it("respecte l'ordre de préférence", () => {
    expect(pickLocale("en-GB,en;q=0.9,fr;q=0.8")).toBe("en");
    expect(pickLocale("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(pickLocale("de;q=1,en;q=0.5,fr;q=0.7")).toBe("fr");
  });
  it("ignore les valeurs à poids nul", () => {
    expect(pickLocale("en;q=0,fr;q=0.1")).toBe("fr");
  });
});
