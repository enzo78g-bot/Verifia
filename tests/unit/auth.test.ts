import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-redirect";
import { firstIssue, loginSchema, mapAuthError, signupSchema } from "@/lib/auth/schemas";

describe("safeNext (protection contre les redirections ouvertes)", () => {
  const fallback = "/fr/account";
  it("accepte un chemin interne", () => expect(safeNext("/en/account/history", fallback)).toBe("/en/account/history"));
  it("refuse un site externe", () => {
    expect(safeNext("https://pirate.example", fallback)).toBe(fallback);
    expect(safeNext("//pirate.example", fallback)).toBe(fallback);
    expect(safeNext("/\\pirate.example", fallback)).toBe(fallback);
  });
  it("refuse une langue inconnue ou une valeur vide", () => {
    expect(safeNext("/de/account", fallback)).toBe(fallback);
    expect(safeNext(null, fallback)).toBe(fallback);
  });
});

describe("inscription", () => {
  const valid = { email: " Alice@Example.com ", password: "un-mot-de-passe-long", confirm: "un-mot-de-passe-long", terms: "on" };
  it("accepte une inscription valide et normalise l'e-mail", () => {
    const r = signupSchema.safeParse(valid);
    expect(r.success && r.data.email).toBe("alice@example.com");
  });
  it("exige 12 caractères", () => {
    const r = signupSchema.safeParse({ ...valid, password: "court", confirm: "court" });
    expect(!r.success && firstIssue(r.error)).toBe("passwordShort");
  });
  it("exige deux mots de passe identiques", () => {
    const r = signupSchema.safeParse({ ...valid, confirm: "autre-mot-de-passe" });
    expect(!r.success && firstIssue(r.error)).toBe("passwordMismatch");
  });
  it("exige l'acceptation des conditions", () => {
    const r = signupSchema.safeParse({ ...valid, terms: undefined });
    expect(!r.success && firstIssue(r.error)).toBe("termsRequired");
  });
  it("refuse un e-mail invalide", () => {
    const r = signupSchema.safeParse({ ...valid, email: "pas-un-email" });
    expect(!r.success && firstIssue(r.error)).toBe("emailInvalid");
  });
});

describe("connexion", () => {
  it("refuse un mot de passe vide", () => expect(loginSchema.safeParse({ email: "a@b.fr", password: "" }).success).toBe(false));
});

describe("mapAuthError", () => {
  it("traduit les codes Supabase connus", () => {
    expect(mapAuthError({ code: "invalid_credentials", status: 400 })).toBe("invalidCredentials");
    expect(mapAuthError({ code: "email_not_confirmed" })).toBe("emailNotConfirmed");
    expect(mapAuthError({ status: 429 })).toBe("rateLimited");
    expect(mapAuthError({ code: "otp_expired" })).toBe("linkInvalid");
  });
  it("ne révèle rien des erreurs inconnues", () => expect(mapAuthError({ code: "database_error" })).toBe("generic"));
});
