import { Suspense } from "react";
import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/account/skeleton";
import { Notice } from "@/components/ui/notice";
import { requireStaff } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    <Container className="py-10">
      <Suspense fallback={<Skeleton lines={6} />}>
        <StaffGate>{children}</StaffGate>
      </Suspense>
    </Container>
  );
}

/** Contrôle du rôle côté serveur avant d'afficher quoi que ce soit. */
async function StaffGate({ children }: { children: React.ReactNode }) {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  if (!createAdminClient()) return <Notice tone="warning">{t.admin.unavailable}</Notice>;
  const staff = await requireStaff(locale, "moderator");
  const items = [
    { href: `/${locale}/admin`, label: t.admin.nav.dashboard },
    { href: `/${locale}/admin/moderation`, label: t.admin.nav.moderation },
    ...(staff.role === "admin"
      ? [
          { href: `/${locale}/admin/users`, label: t.admin.nav.users },
          { href: `/${locale}/admin/catalog`, label: t.admin.nav.catalog },
          { href: `/${locale}/admin/audit`, label: t.admin.nav.audit },
        ]
      : []),
  ];
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">{t.admin.title}</h1>
      <nav aria-label={t.admin.title} className="mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="whitespace-nowrap border-b-2 border-transparent px-4 py-3 text-sm text-ink-muted hover:border-line hover:text-ink">
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="py-8">{children}</div>
    </>
  );
}
