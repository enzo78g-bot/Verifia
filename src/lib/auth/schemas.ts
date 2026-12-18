import { z } from "zod";

export const PASSWORD_MIN = 12;

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email({ error: "emailInvalid" })).pipe(z.string().max(254, { error: "emailInvalid" }));
const passwordSchema = z.string().min(PASSWORD_MIN, { error: "passwordShort" }).max(128, { error: "passwordShort" });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "invalidCredentials" }),
});

export const signupSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    terms: z.literal("on", { error: "termsRequired" }),
  })
  .refine((v) => v.password === v.confirm, { error: "passwordMismatch", path: ["confirm"] });

export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { error: "passwordMismatch", path: ["confirm"] });

export type AuthErrorKey =
  | "emailInvalid"
  | "passwordShort"
  | "passwordMismatch"
  | "termsRequired"
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "rateLimited"
  | "linkInvalid"
  | "sessionExpired"
  | "generic";

const known = new Set<AuthErrorKey>([
  "emailInvalid",
  "passwordShort",
  "passwordMismatch",
  "termsRequired",
  "invalidCredentials",
]);

/** Première erreur de validation, sous forme de clé de traduction. */
export function firstIssue(error: z.ZodError): AuthErrorKey {
  const message = error.issues[0]?.message as AuthErrorKey | undefined;
  return message && known.has(message) ? message : "generic";
}

/** Traduit une erreur Supabase Auth en clé de traduction, sans révéler de détail technique. */
export function mapAuthError(error: { code?: string; status?: number } | null): AuthErrorKey {
  if (!error) return "generic";
  if (error.status === 429 || error.code === "over_request_rate_limit" || error.code === "over_email_send_rate_limit")
    return "rateLimited";
  if (error.code === "invalid_credentials") return "invalidCredentials";
  if (error.code === "email_not_confirmed") return "emailNotConfirmed";
  if (error.code === "weak_password") return "passwordShort";
  if (error.code === "otp_expired" || error.code === "flow_state_expired") return "linkInvalid";
  if (error.code === "session_not_found" || error.code === "session_expired") return "sessionExpired";
  return "generic";
}

export type FormState = { error?: AuthErrorKey; done?: boolean };
