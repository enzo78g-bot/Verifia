import { describe, expect, it } from "vitest";
import { FILE_MAX_BYTES, validateFile, validateText, validateUrl } from "@/lib/submission";

describe("validateText", () => {
  it("refuse un texte trop court", () => expect(validateText("  bonjour  ")).toBe("textTooShort"));
  it("accepte un SMS normal", () =>
    expect(validateText("Votre colis est bloqué, payez 1,99 € ici : https://exemple.fr")).toBeNull());
  it("refuse un texte trop long", () => expect(validateText("a".repeat(10_001))).toBe("textTooLong"));
});

describe("validateUrl", () => {
  it("accepte http et https", () => {
    expect(validateUrl("https://www.ameli.fr")).toBeNull();
    expect(validateUrl("http://colis-suivi.info/abc")).toBeNull();
  });
  it("refuse les autres schémas et adresses invalides", () => {
    expect(validateUrl("javascript:alert(1)")).toBe("urlInvalid");
    expect(validateUrl("ftp://exemple.fr")).toBe("urlInvalid");
    expect(validateUrl("exemple.fr")).toBe("urlInvalid");
    expect(validateUrl("https://localhost")).toBe("urlInvalid");
  });
});

describe("validateFile", () => {
  it("exige un fichier", () => expect(validateFile(null)).toBe("fileMissing"));
  it("accepte une capture PNG", () => expect(validateFile({ name: "sms.png", type: "image/png", size: 200_000 })).toBeNull());
  it("accepte un HEIC sans type MIME (iPhone)", () =>
    expect(validateFile({ name: "IMG_0001.HEIC", type: "", size: 1_000_000 })).toBeNull());
  it("refuse un exécutable", () =>
    expect(validateFile({ name: "facture.exe", type: "application/x-msdownload", size: 1000 })).toBe("fileType"));
  it("refuse un fichier trop lourd", () =>
    expect(validateFile({ name: "scan.pdf", type: "application/pdf", size: FILE_MAX_BYTES + 1 })).toBe("fileSize"));
});
