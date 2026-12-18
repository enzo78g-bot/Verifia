import { Suspense } from "react";
import Link from "next/link";
import { getSessionUser } from "@/lib/account/data";
import { getAppRole } from "@/lib/admin/auth";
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
        <Suspense fallback={null}>
          <AdminLink locale={locale} label={t.account.nav.admin} />
        </Suspense>
      </nav>
      <div className="py-8">{children}</div>
    </Container>
  );
}

/** Lien vers l'administration, affiché seulement aux modérateurs et administrateurs. */
async function AdminLink({ locale, label }: { locale: string; label: string }) {
  const user = await getSessionUser();
  if (!user || (await getAppRole(user.id)) === "user") return null;
  return (
    <Link href={`/${locale}/admin`} className="whitespace-nowrap border-b-2 border-transparent px-4 py-3 text-sm font-medium text-brand-700 hover:border-line">
      {label}
    </Link>
  );
}
