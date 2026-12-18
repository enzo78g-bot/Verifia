import { Check } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";

export type PlanPrice = { amount: string; interval: string } | null;

/**
 * Cartes des offres. Les prix affichés viennent de Stripe ; sans Stripe,
 * on affiche « Prix au lancement » plutôt qu'un prix inventé.
 * actions : bouton ou lien propre à chaque offre (page Offres uniquement).
 */
export function Plans({
  t,
  prices,
  actions,
}: {
  t: Dictionary["plans"];
  prices?: Partial<Record<"premium" | "pro", PlanPrice>>;
  actions?: Partial<Record<"free" | "premium" | "pro", React.ReactNode>>;
}) {
  const plans = [
    { key: "free" as const, highlight: false },
    { key: "premium" as const, highlight: true },
    { key: "pro" as const, highlight: false },
  ];
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {plans.map(({ key, highlight }) => {
        const price = key === "free" ? null : prices?.[key];
        return (
          <li
            key={key}
            className={cn(
              "flex flex-col rounded-2xl border bg-surface p-6",
              highlight ? "border-brand-300 shadow-[var(--shadow-raised)] ring-1 ring-brand-200" : "border-line",
            )}
          >
            <h3 className="text-lg font-semibold text-ink">{t[key].name}</h3>
            <p className="mt-1 text-sm text-ink-muted">{t[key].tagline}</p>
            {key === "free" ? (
              <p className="mt-5 text-2xl font-semibold text-ink">0 €</p>
            ) : price ? (
              <p className="mt-5 text-2xl font-semibold text-ink">
                {price.amount} <span className="text-sm font-normal text-ink-muted">{t.perMonth}</span>
              </p>
            ) : (
              <p className="mt-5 text-sm font-medium text-brand-700">{t.priceSoon}</p>
            )}
            <ul className="mt-5 flex-1 space-y-3 border-t border-line pt-5">
              {t[key].features.map((feature) => (
                <li key={feature} className="flex gap-3 text-sm text-ink">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" />
                  {feature}
                </li>
              ))}
            </ul>
            {actions?.[key] && <div className="mt-6">{actions[key]}</div>}
          </li>
        );
      })}
    </ul>
  );
}
