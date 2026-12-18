import { LogOut, UserRound } from "lucide-react";
import { getSessionUser } from "@/lib/account/data";
import { signOut } from "@/lib/auth/actions";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";

type Labels = { login: string; signup: string; account: string; logout: string };

/** Boutons de compte : lit la session, donc rendu à la demande (dans un Suspense). */
export async function HeaderAuth({ locale, labels }: { locale: Locale; labels: Labels }) {
  const user = await getSessionUser();
  if (user) {
    return (
      <div className="flex items-center gap-2">
        <ButtonLink href={`/${locale}/account`} variant="secondary" size="sm">
          <UserRound aria-hidden className="size-4" />
          {labels.account}
        </ButtonLink>
        <form action={signOut}>
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className={buttonClasses("ghost", "sm")} aria-label={labels.logout} title={labels.logout}>
            <LogOut aria-hidden className="size-4" />
          </button>
        </form>
      </div>
    );
  }
  return <GuestButtons locale={locale} labels={labels} />;
}

export function GuestButtons({ locale, labels }: { locale: Locale; labels: Labels }) {
  return (
    <div className="flex items-center gap-2">
      <ButtonLink href={`/${locale}/login`} variant="ghost" size="sm">
        {labels.login}
      </ButtonLink>
      <ButtonLink href={`/${locale}/signup`} size="sm">
        {labels.signup}
      </ButtonLink>
    </div>
  );
}
