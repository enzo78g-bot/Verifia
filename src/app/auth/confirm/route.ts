import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { localeFrom, safeNext } from "@/lib/safe-redirect";

const allowedTypes: EmailOtpType[] = ["signup", "recovery", "email", "email_change", "invite"];

/** Lien reçu par e-mail (confirmation d'inscription, mot de passe oublié). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"), "/fr/account");
  const locale = localeFrom(next.split("/")[1]);

  if (isSupabaseConfigured() && tokenHash && type && allowedTypes.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  return NextResponse.redirect(new URL(`/${locale}/login?error=linkInvalid`, origin));
}
