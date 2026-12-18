import "server-only";
import Stripe from "stripe";

/**
 * Client Stripe. Renvoie null si les clés ne sont pas configurées :
 * le paiement est alors affiché comme indisponible. Aucun paiement n'est
 * jamais simulé : un abonnement n'est activé que par un webhook signé de Stripe.
 */
let client: Stripe | null = null;
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

export function isBillingConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_PRICE_PREMIUM && process.env.STRIPE_PRICE_PRO);
}

export function priceIdFor(plan: "premium" | "pro"): string | null {
  return (plan === "premium" ? process.env.STRIPE_PRICE_PREMIUM : process.env.STRIPE_PRICE_PRO) || null;
}

export function planForPrice(priceId: string | null | undefined): "premium" | "pro" | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_PREMIUM) return "premium";
  if (priceId === process.env.STRIPE_PRICE_PRO) return "pro";
  return null;
}

export type DisplayPrice = { amount: string; interval: string } | null;

/** Prix réels lus chez Stripe (aucun prix inventé). */
export async function getDisplayPrices(locale: "fr" | "en"): Promise<Record<"premium" | "pro", DisplayPrice>> {
  const stripe = getStripe();
  const out: Record<"premium" | "pro", DisplayPrice> = { premium: null, pro: null };
  if (!stripe) return out;
  for (const plan of ["premium", "pro"] as const) {
    const id = priceIdFor(plan);
    if (!id) continue;
    try {
      const price = await stripe.prices.retrieve(id);
      if (price.unit_amount == null) continue;
      out[plan] = {
        amount: new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: price.currency.toUpperCase() }).format(price.unit_amount / 100),
        interval: price.recurring?.interval ?? "month",
      };
    } catch {
      out[plan] = null;
    }
  }
  return out;
}
