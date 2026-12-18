import { Check } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";

export function Plans({ t }: { t: Dictionary["plans"] }) {
  const plans = [
    { key: "free" as const, highlight: false },
    { key: "premium" as const, highlight: true },
    { key: "pro" as const, highlight: false },
  ];
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {plans.map(({ key, highlight }) => (
        <li
          key={key}
          className={cn(
            "flex flex-col rounded-2xl border bg-surface p-6",
            highlight ? "border-brand-300 shadow-[var(--shadow-raised)] ring-1 ring-brand-200" : "border-line",
          )}
        >
          <h3 className="text-lg font-semibold text-ink">{t[key].name}</h3>
          <p className="mt-1 text-sm text-ink-muted">{t[key].tagline}</p>
          <p className="mt-5 text-sm font-medium text-brand-700">{t.priceSoon}</p>
          <ul className="mt-5 space-y-3 border-t border-line pt-5">
            {t[key].features.map((feature) => (
              <li key={feature} className="flex gap-3 text-sm text-ink">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" />
                {feature}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
