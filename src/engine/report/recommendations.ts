import type { CategoryCode, RiskLevel, Signal } from "../types";

/**
 * Recommandations sous forme de codes, traduits par l'interface
 * (messages/*.json → result.reco.*). Choisies selon les indices trouvés.
 */
export function recommend(level: RiskLevel | null, category: CategoryCode | null, signals: Signal[], hasLinks = true): string[] {
  const has = (code: string) => signals.some((s) => s.code === code && s.polarity === "suspicious");
  const out = new Set<string>();

  if (level === "high" || level === "moderate") {
    out.add(hasLinks ? "doNotClick" : "doNotReply");
    out.add("doNotPay");
  }
  if (has("codeRequest")) out.add("neverShareCode");
  if (has("credentialsRequest") || has("cardRequest")) out.add("neverGiveCredentials");
  if (has("transferToSafeAccount") || has("bankPretext")) out.add("callBankOfficial");
  if (has("remoteAccess")) out.add("noRemoteAccess");
  if (has("offPlatform") || has("marketplacePretext") || category === "marketplace") out.add("stayOnPlatform");
  if (has("housingPretext") || category === "housing") out.add("visitBeforePaying");
  if (has("governmentPretext")) out.add("useOfficialSite");
  if (has("identityRequest")) out.add("protectId");
  if (has("invoiceChange")) out.add("confirmByPhone");
  if (has("lookalikeDomain") || has("brandInUnofficialDomain")) out.add("typeAddressYourself");
  if (level === "high") {
    out.add("reportIt");
    out.add("ifPaidCallBank");
  }
  if (level === "low") out.add("stayVigilant");
  out.add("askSomeone");
  return [...out];
}
