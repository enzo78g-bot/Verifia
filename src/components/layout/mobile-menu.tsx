"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

type Item = { href: string; label: string };

export function MobileMenu({
  items,
  login,
  signup,
  labels,
}: {
  items: Item[];
  login: Item;
  signup: Item;
  labels: { open: string; close: string };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Ferme le menu après chaque changement de page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? labels.close : labels.open}
        className="inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-surface-muted"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>
      {open && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full animate-fade-in border-b border-line bg-surface px-4 pb-6 pt-2 shadow-[var(--shadow-raised)]"
        >
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block rounded-lg px-3 py-3 text-base text-ink hover:bg-surface-muted">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href={login.href} className={buttonClasses("secondary", "md")}>
              {login.label}
            </Link>
            <Link href={signup.href} className={buttonClasses("primary", "md")}>
              {signup.label}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
