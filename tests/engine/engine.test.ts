import { describe, expect, it } from "vitest";
import { analyze } from "@/engine";
import { computeScore, levelOf, weigh } from "@/engine/scoring/score";
import { evidenceIsInText } from "@/engine/llm/analyze-utils";
import { isPublicIp, assertFetchableUrl } from "@/engine/checks/safe-fetch";
import { SCAMS, LEGIT, type Fixture } from "./fixtures";

const verdictOk = (f: Fixture, score: number) =>
  f.expect === "high" ? score >= 70 : f.expect === "notLow" ? score >= 31 : score <= 30;

describe("moteur : exemples d'arnaques et de messages légitimes", () => {
  it.each([...SCAMS, ...LEGIT].map((f) => [f.id, f] as const))("%s", async (_id, f) => {
    const r = await analyze({ locale: "fr", text: f.text });
    expect(r.status).toBe("completed");
    expect(verdictOk(f, r.score!), `${f.id} → ${r.score} (${r.suspicious.map((s) => s.code).join(",")})`).toBe(true);
    if (f.category) expect(r.category).toBe(f.category);
  });

  it("mesure les faux positifs et faux négatifs", async () => {
    let fn = 0;
    let fp = 0;
    for (const f of SCAMS) if (((await analyze({ locale: "fr", text: f.text })).score ?? 0) <= 30) fn++;
    for (const f of LEGIT) if (((await analyze({ locale: "fr", text: f.text })).score ?? 0) > 30) fp++;
    console.info(`Faux négatifs : ${fn}/${SCAMS.length}, faux positifs : ${fp}/${LEGIT.length}`);
    expect(fn).toBe(0);
    expect(fp).toBe(0);
  });
});

describe("moteur : règles générales", () => {
  it("renvoie « analyse insuffisante » pour un texte trop court", async () => {
    const r = await analyze({ locale: "fr", text: "salut" });
    expect(r.status).toBe("insufficient");
    expect(r.score).toBeNull();
  });

  it("chaque indice suspect cite un extrait réel du texte", async () => {
    const f = SCAMS[3];
    const r = await analyze({ locale: "fr", text: f.text });
    for (const s of r.suspicious.filter((x) => x.source === "observed" && !x.code.match(/Domain|Link|Tld/i))) {
      expect(f.text).toContain(s.evidence!);
    }
  });

  it("signale l'absence d'IA et de vérifications comme limites", async () => {
    const r = await analyze({ locale: "fr", text: SCAMS[0].text });
    expect(r.limitations).toContain("noAi");
    expect(r.limitations).toContain("noReputation");
  });

  it("une hypothèse de l'IA compte pour moitié", () => {
    expect(weigh({ code: "codeRequest", polarity: "suspicious", source: "ai_hypothesis" })!.weight).toBeCloseTo(0.275);
  });

  it("un code inconnu de l'IA est ignoré", () => {
    expect(weigh({ code: "inventé", polarity: "suspicious", source: "ai_hypothesis" })).toBeNull();
  });

  it("le plancher Web Risk ne vaut que pour un indice vérifié", () => {
    const verified = weigh({ code: "flaggedByWebRisk", polarity: "suspicious", source: "verified" })!;
    expect(computeScore([verified])).toBeGreaterThanOrEqual(85);
  });

  it("niveaux : 0-30 faible, 31-69 modéré, 70-100 élevé", () => {
    expect(levelOf(30)).toBe("low");
    expect(levelOf(31)).toBe("moderate");
    expect(levelOf(69)).toBe("moderate");
    expect(levelOf(70)).toBe("high");
  });

  it("l'IA ne peut pas citer une preuve absente du texte", () => {
    expect(evidenceIsInText("payez 1,99 €", "Merci de PAYEZ 1,99 € vite")).toBe(true);
    expect(evidenceIsInText("donnez votre code", "Bonjour, à demain")).toBe(false);
  });

  it("intègre les indices de l'IA et son résumé", async () => {
    const r = await analyze(
      { locale: "fr", text: "Bonjour, merci de me renvoyer le code reçu, c'est pour finaliser la vente." },
      { ai: async () => ({ signals: [{ code: "codeRequest", polarity: "suspicious", source: "ai_hypothesis", evidence: "renvoyer le code reçu" }], category: "marketplace", looksLegitimate: false, summary: "Résumé IA", usage: { inputTokens: 10, outputTokens: 5 } }) },
    );
    expect(r.aiSummary).toBe("Résumé IA");
    expect(r.limitations).not.toContain("noAi");
  });

  it("si l'IA échoue, l'analyse continue avec les règles", async () => {
    const r = await analyze({ locale: "fr", text: SCAMS[0].text }, { ai: async () => { throw new Error("down"); } });
    expect(r.status).toBe("completed");
    expect(r.limitations).toContain("aiFailed");
  });
});

describe("protection SSRF", () => {
  it.each(["127.0.0.1", "10.0.0.5", "192.168.1.1", "169.254.169.254", "172.16.0.1", "100.64.0.1", "::1", "fd00::1", "::ffff:127.0.0.1", "0.0.0.0"])("bloque %s", (ip) => {
    expect(isPublicIp(ip)).toBe(false);
  });
  it("autorise une IP publique", () => expect(isPublicIp("8.8.8.8")).toBe(true));
  it.each(["file:///etc/passwd", "http://localhost/", "http://user:pass@example.com", "http://example.com:8080/", "http://[::1]/", "ftp://example.com", "http://metadata.internal/"])("refuse %s", (u) => {
    expect(() => assertFetchableUrl(u)).toThrow();
  });
});
