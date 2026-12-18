import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href } from "@/lib/routes";
import { Container } from "@/components/ui/container";
import { Suspense } from "react";
import { HeaderAuth, GuestButtons } from "./header-auth";
import { Logo } from "./logo";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";

export async function Header() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const items = [
    { href: href(locale, "check"), label: t.nav.check },
    { href: href(locale, "howItWorks"), label: t.nav.howItWorks },
    { href: href(locale, "prevention"), label: t.nav.prevention },
    { href: href(locale, "community"), label: t.nav.community },
    { href: href(locale, "pricing"), label: t.nav.pricing },
    { href: href(locale, "faq"), label: t.nav.faq },
  ];
  const login = { href: href(locale, "login"), label: t.nav.login };
  const signup = { href: href(locale, "signup"), label: t.nav.signup };
  const authLabels = { login: t.nav.login, signup: t.nav.signup, account: t.auth.account, logout: t.auth.logout };

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/85 backdrop-blur">
      <Container className="relative flex h-16 items-center justify-between gap-4">
        <Logo href={href(locale, "home") || `/${locale}`} />
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher current={locale} label={t.nav.language} />
          <div className="hidden md:block">
            <Suspense fallback={<GuestButtons locale={locale} labels={authLabels} />}>
              <HeaderAuth locale={locale} labels={authLabels} />
            </Suspense>
          </div>
          <MobileMenu items={items} login={login} signup={signup} labels={{ open: t.nav.menu, close: t.nav.close }} />
        </div>
      </Container>
    </header>
  );
}
