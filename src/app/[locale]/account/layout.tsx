import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";

export default async function AccountLayout({ children }: LayoutProps<"/[locale]/account">) {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const items = [
    { href: `/${locale}/account`, label: t.account.nav.dashboard },
    { href: `/${locale}/account/history`, label: t.account.nav.history },
    { href: `/${locale}/account/billing`, label: t.account.nav.billing },
    { href: `/${locale}/account/organization`, label: t.account.nav.organization },
    { href: `/${locale}/account/settings`, label: t.account.nav.settings },
  ];
  return (
    <Container className="py-10">
      <nav aria-label={t.account.title} className="flex gap-1 overflow-x-auto border-b border-line">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="whitespace-nowrap border-b-2 border-transparent px-4 py-3 text-sm text-ink-muted hover:border-line hover:text-ink">
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="py-8">{children}</div>
    </Container>
  );
}
