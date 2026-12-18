"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

/** Lien vers la même page dans l'autre langue. */
export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname() ?? `/${current}`;
  const rest = pathname.split("/").slice(2).join("/");
  return (
    <nav aria-label={label} className="flex items-center rounded-lg border border-line p-0.5 text-xs font-medium">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}`}
          hrefLang={l}
          aria-current={l === current ? "true" : undefined}
          className={cn(
            "rounded-md px-2 py-1 uppercase transition-colors",
            l === current ? "bg-brand-600 text-white" : "text-ink-muted hover:text-ink",
          )}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
