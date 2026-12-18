import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireStaff } from "@/lib/admin/auth";
import { listCategories, listIndicators } from "@/lib/admin/data";
import { addIndicator, removeIndicator, toggleCategory } from "@/lib/admin/actions";
import { Skeleton } from "@/components/account/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { CategoryCode } from "@/engine/types";

export default function CatalogPage() {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <Catalog />
    </Suspense>
  );
}

async function Catalog() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  await requireStaff(locale, "admin");
  const [categories, indicators] = await Promise.all([listCategories(), listIndicators()]);
  const tc = t.admin.catalog;
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">{tc.categories}</h2>
        <ul className="mt-4 divide-y divide-line">
          {categories.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="text-ink">{t.categories[c.code as CategoryCode]?.title ?? c.code}</span>
              <div className="flex items-center gap-2">
                <Badge tone={c.active ? "low" : "neutral"}>{c.active ? tc.active : tc.inactive}</Badge>
                <form action={toggleCategory}>
                  <input type="hidden" name="code" value={c.code} />
                  <input type="hidden" name="active" value={String(!c.active)} />
                  <Button type="submit" size="sm" variant="ghost">
                    {c.active ? tc.disable : tc.enable}
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">{tc.indicators}</h2>
        <form action={addIndicator} className="mt-4 flex gap-2">
          <label className="sr-only" htmlFor="new-domain">
            {tc.domain}
          </label>
          <input id="new-domain" name="domain" placeholder={tc.addDomain} required className={cn(inputClasses, "flex-1")} />
          <Button type="submit">{tc.add}</Button>
        </form>
        {indicators.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">{tc.empty}</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {indicators.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate text-ink">
                  {i.kind} · {i.is_hashed ? tc.hashed : i.value} · <span className="text-ink-subtle">{tc.source} {i.source.split(":")[0]}</span>
                </span>
                <form action={removeIndicator}>
                  <input type="hidden" name="id" value={i.id} />
                  <Button type="submit" size="sm" variant="ghost" className="text-risk-high">
                    {tc.remove}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
