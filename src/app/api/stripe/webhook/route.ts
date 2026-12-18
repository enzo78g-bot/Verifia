import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe, planForPrice } from "@/server/billing/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Webhook Stripe : seule source de vérité pour activer, modifier ou arrêter
 * un abonnement. La signature est vérifiée sur le corps brut de la requête.
 */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const admin = createAdminClient();
  if (!stripe || !secret || !admin) return NextResponse.json({ error: "billingUnavailable" }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "noSignature" }, { status: 400 });
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "badSignature" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed": {
      const sub = event.data.object as Stripe.Subscription;
      await upsertSubscription(admin, sub);
      break;
    }
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription" && typeof session.subscription === "string") {
        // On relit l'abonnement chez Stripe plutôt que de faire confiance à l'événement seul.
        const sub = await stripe.subscriptions.retrieve(session.subscription);
        await upsertSubscription(admin, sub);
      }
      break;
    }
    default:
      break;
  }
  return NextResponse.json({ received: true });
}

async function upsertSubscription(admin: NonNullable<ReturnType<typeof createAdminClient>>, sub: Stripe.Subscription) {
  const item = sub.items.data[0];
  const plan = planForPrice(item?.price.id) ?? (sub.metadata.plan as "premium" | "pro" | undefined);
  if (!plan) return;
  const userId = sub.metadata.user_id || null;
  const orgId = sub.metadata.org_id || null;
  if (!userId && !orgId) return;
  const status = sub.status;
  await admin.from("subscriptions").upsert(
    {
      user_id: orgId ? null : userId,
      org_id: orgId,
      plan,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      stripe_subscription_id: sub.id,
      status,
      current_period_end: item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" },
  );
  await admin.from("audit_logs").insert({
    actor_id: null,
    action: "subscription.sync",
    target_type: orgId ? "organization" : "user",
    target_id: orgId ?? userId,
    metadata: { plan, status, subscription: sub.id },
  });
}
