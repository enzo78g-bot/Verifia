import { describe, expect, it } from "vitest";
import { anonymize } from "@/engine/anonymize";

describe("anonymisation des signalements", () => {
  it("retire e-mail, téléphone, IBAN, carte et adresse", () => {
    const out = anonymize(
      "Bonjour Marie Dupont, écrivez à jean.martin@gmail.com ou au 06 12 34 56 78 / +33 6 12 34 56 78. IBAN FR76 3000 6000 0112 3456 7890 189. Carte 4970 1012 3456 7893. Adresse : 12 rue de la Paix, 75002 Paris.",
    );
    expect(out).not.toMatch(/Marie|Dupont|jean\.martin|06 12|\+33 6|FR76|4970|rue de la Paix|75002/);
    expect(out).toContain("[e-mail]");
    expect(out).toContain("[téléphone]");
    expect(out).toContain("[IBAN]");
    expect(out).toContain("[carte]");
  });

  it("garde le domaine des liens mais retire le chemin", () => {
    const out = anonymize("Payez ici : https://colis-suivi.top/track?id=marie.dupont&c=123456");
    expect(out).toContain("https://colis-suivi.top/…");
    expect(out).not.toContain("marie");
  });

  it("retire les codes et numéros de dossier", () => {
    const out = anonymize("Votre code est 482913. Référence : AB12CD34.");
    expect(out).not.toMatch(/482913|AB12CD34/);
  });

  it("garde les montants et le texte utile", () => {
    const out = anonymize("Réglez 1,99 € de frais de douane sous 24h.");
    expect(out).toBe("Réglez 1,99 € de frais de douane sous 24h.");
  });
});
