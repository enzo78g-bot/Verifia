import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStripe } from "@/server/billing/stripe";
import { getSessionUser } from "@/lib/account/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site-url";

const Body = z.object({ locale: z.enum(["fr", "en"]), orgId: z.uuid().optional() });

/** Portail client Stripe : factures, moyen de paiement, résiliation. */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const admin = createAdminClient();
  if (!stripe || !admin) return NextResponse.json({ error: "billingUnavailable" }, { status: 503 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "loginRequired" }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "badRequest" }, { status: 400 });

  if (parsed.data.orgId) {
    const { data: member } = await admin.from("organization_members").select("role").eq("org_id", parsed.data.orgId).eq("user_id", user.id).maybeSingle();
    if (!member || !["owner", "admin"].includes(member.role as string)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { data } = await admin
    .from("subscriptions")
    .select("stripe_customer_id")
    .match(parsed.data.orgId ? { org_id: parsed.data.orgId } : { user_id: user.id })
    .not("stripe_customer_id", "is", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data?.stripe_customer_id) return NextResponse.json({ error: "noSubscription" }, { status: 404 });

  const session = await stripe.billingPortal.sessions.create({
    customer: data.stripe_customer_id as string,
    return_url: `${await siteUrl()}/${parsed.data.locale}/account/billing`,
  });
  return NextResponse.json({ url: session.url });
}
