import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Rafraîchit la session Supabase à chaque navigation et renvoie l'identifiant
 * de l'utilisateur (ou null). Les cookies mis à jour sont copiés sur `response`.
 */
export async function refreshSession(request: NextRequest, response: NextResponse) {
  if (!isSupabaseConfigured()) return { response, userId: null as string | null };

  let current = response;
  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        current = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) current.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) current.headers.set(key, value);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  return { response: current, userId: (data?.claims?.sub as string | undefined) ?? null };
}
