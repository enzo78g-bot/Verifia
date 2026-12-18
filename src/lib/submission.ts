/**
 * Règles de validation d'une soumission. Partagées entre l'interface
 * et (en Phase 4) le serveur, qui revérifiera tout de son côté.
 */
export const TEXT_MIN = 20;
export const TEXT_MAX = 10_000;
export const FILE_MAX_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_FILE_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/heic": [".heic"],
  "image/heif": [".heif"],
  "application/pdf": [".pdf"],
} as const;

export type SubmissionError = "textTooShort" | "textTooLong" | "urlInvalid" | "fileMissing" | "fileType" | "fileSize";

export function validateText(text: string): SubmissionError | null {
  const length = text.trim().length;
  if (length < TEXT_MIN) return "textTooShort";
  if (length > TEXT_MAX) return "textTooLong";
  return null;
}

export function validateUrl(input: string): SubmissionError | null {
  const value = input.trim();
  if (!/^https?:\/\//i.test(value)) return "urlInvalid";
  try {
    const url = new URL(value);
    if (!url.hostname.includes(".")) return "urlInvalid";
    return null;
  } catch {
    return "urlInvalid";
  }
}

export function validateFile(file: { name: string; type: string; size: number } | null): SubmissionError | null {
  if (!file) return "fileMissing";
  const name = file.name.toLowerCase();
  const byType = Object.hasOwn(ACCEPTED_FILE_TYPES, file.type);
  const byExtension = Object.values(ACCEPTED_FILE_TYPES).some((exts) => exts.some((ext) => name.endsWith(ext)));
  if (!byType && !byExtension) return "fileType";
  if (file.size > FILE_MAX_BYTES) return "fileSize";
  return null;
}

export const acceptAttribute = [
  ...Object.keys(ACCEPTED_FILE_TYPES),
  ...Object.values(ACCEPTED_FILE_TYPES).flat(),
].join(",");
