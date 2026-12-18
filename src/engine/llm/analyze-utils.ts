import { normalizeKeepLength } from "../detectors/detect";

/** Vérifie que l'extrait cité existe vraiment dans le texte (casse et accents ignorés). */
export function evidenceIsInText(evidence: string, text: string): boolean {
  const e = normalizeKeepLength(evidence).replace(/\s+/g, " ").trim();
  if (e.length < 3) return false;
  return normalizeKeepLength(text).replace(/\s+/g, " ").includes(e);
}
