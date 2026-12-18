import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStripe, isBillingConfigured, priceIdFor } from "@/server/billing/stripe";
import { getSessionUser } from "@/lib/account/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site-url";

const Body = z.object({ plan: z.enum(["premium", "pro"]), locale: z.enum(["fr", "en"]), orgId: z.uuid().optional() });

/** Crée une session de paiement Stripe Checkout. Le paiement a lieu chez Stripe. */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const admin = createAdminClient();
  if (!stripe || !isBillingConfigured() || !admin) return NextResponse.json({ error: "billingUnavailable" }, { status: 503 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "loginRequired" }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "badRequest" }, { status: 400 });
  const { plan, locale, orgId } = parsed.data;

  // L'offre Pro est rattachée à une organisation dont on est propriétaire ou admin.
  if (plan === "pro") {
    if (!orgId) return NextResponse.json({ error: "orgRequired" }, { status: 400 });
    const { data: member } = await admin.from("organization_members").select("role").eq("org_id", orgId).eq("user_id", user.id).maybeSingle();
    if (!member || !["owner", "admin"].includes(member.role as string)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  // Réutilise le client Stripe existant s'il y en a un.
  const owner = plan === "pro" ? { org_id: orgId! } : { user_id: user.id };
  const { data: existing } = await admin
    .from("subscriptions")
    .select("stripe_customer_id, status")
    .match(owner)
    .not("stripe_customer_id", "is", null)
    .limit(1)
    .maybeSingle();
  if (existing && ["active", "trialing", "past_due"].includes(existing.status as string)) {
    return NextResponse.json({ error: "alreadySubscribed" }, { status: 409 });
  }

  const base = await siteUrl();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceIdFor(plan)!, quantity: 1 }],
    customer: (existing?.stripe_customer_id as string | undefined) ?? undefined,
    customer_email: existing?.stripe_customer_id ? undefined : (user.email ?? undefined),
    client_reference_id: user.id,
    metadata: { user_id: user.id, org_id: orgId ?? "", plan },
    subscription_data: { metadata: { user_id: plan === "pro" ? "" : user.id, org_id: orgId ?? "", plan } },
    locale: locale === "fr" ? "fr" : "en",
    allow_promotion_codes: true,
    success_url: `${base}/${locale}/account/billing?checkout=success`,
    cancel_url: `${base}/${locale}/pricing?checkout=cancelled`,
  });
  return NextResponse.json({ url: session.url });
}
