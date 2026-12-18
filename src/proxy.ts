import { NextResponse, type NextRequest } from "next/server";
import { isLocale, pickLocale } from "@/i18n/config";
import { refreshSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  // 1. Ajoute la langue dans l'adresse quand elle manque : /faq -> /fr/faq.
  if (!isLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${pickLocale(request.headers.get("accept-language"))}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  // 2. Rafraîchit la session de l'utilisateur connecté.
  const { response, userId } = await refreshSession(request, NextResponse.next({ request }));

  // 3. L'espace compte est réservé aux utilisateurs connectés.
  if (!userId && (pathname.startsWith(`/${first}/account`) || pathname.startsWith(`/${first}/admin`))) {
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/login`;
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Ignore les fichiers internes, l'API et les routes d'authentification.
  matcher: ["/((?!_next|api|auth|.*\\..*).*)"],
};
