import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href, type RouteKey } from "@/lib/routes";
import { Container } from "@/components/ui/container";
import { Logo } from "./logo";

export async function Footer() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const columns: { title: string; links: { key: RouteKey; label: string }[] }[] = [
    {
      title: t.footer.product,
      links: [
        { key: "check", label: t.nav.check },
        { key: "howItWorks", label: t.nav.howItWorks },
        { key: "pricing", label: t.nav.pricing },
        { key: "developers", label: t.footer.developers },
      ],
    },
    {
      title: t.footer.resources,
      links: [
        { key: "prevention", label: t.nav.prevention },
        { key: "community", label: t.nav.community },
        { key: "faq", label: t.nav.faq },
        { key: "contact", label: t.footer.contact },
      ],
    },
    {
      title: t.footer.legal,
      links: [
        { key: "notice", label: t.footer.notice },
        { key: "privacy", label: t.footer.privacy },
        { key: "terms", label: t.footer.terms },
      ],
    },
  ];

  return (
    <footer className="mt-auto border-t border-line bg-surface-muted">
      <Container className="grid gap-10 py-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Logo href={`/${locale}`} />
          <p className="mt-3 text-sm text-ink-muted">{t.footer.tagline}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold text-ink">{col.title}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map((link) => (
                <li key={link.key}>
                  <Link href={href(locale, link.key)} className="text-sm text-ink-muted hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="flex flex-col gap-2 border-t border-line py-6 text-xs text-ink-subtle sm:flex-row sm:justify-between">
        <p>{t.footer.disclaimer}</p>
        <p>© {t.footer.rights}</p>
      </Container>
    </footer>
  );
}
