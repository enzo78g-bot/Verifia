import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireStaff } from "@/lib/admin/auth";
import { getAdminStats } from "@/lib/admin/data";
import { Skeleton } from "@/components/account/skeleton";
import type { CategoryCode } from "@/engine/types";

export default function AdminDashboard() {
  return (
    <Suspense fallback={<Skeleton lines={4} />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  await requireStaff(locale, "moderator");
  const s = await getAdminStats();
  if (!s) return null;
  const ts = t.admin.stats;
  const nf = new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB");
  const tiles = [
    [ts.users, nf.format(s.users)],
    [ts.analyses7d, nf.format(s.analyses7d)],
    [ts.analyses30d, nf.format(s.analyses30d)],
    [ts.pending, nf.format(s.pendingReports)],
    [ts.premium, nf.format(s.activeSubscriptions.premium)],
    [ts.pro, nf.format(s.activeSubscriptions.pro)],
    [ts.aiCost, `${s.aiCost30dUsd.toFixed(2)} $`],
    [ts.tokens, `${nf.format(s.tokens30d.input)} / ${nf.format(s.tokens30d.output)}`],
  ];
  const levels = [
    ["low", t.result.levels.low, "bg-risk-low"],
    ["moderate", t.result.levels.moderate, "bg-risk-mid"],
    ["high", t.result.levels.high, "bg-risk-high"],
    ["insufficient", ts.insufficient, "bg-ink-subtle"],
  ] as const;
  const total = Math.max(1, Object.values(s.byLevel).reduce((a, b) => a + b, 0));
  return (
    <div className="space-y-8">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-5">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">{ts.byLevel}</h2>
        <ul className="mt-4 space-y-3">
          {levels.map(([key, label, color]) => {
            const n = s.byLevel[key];
            return (
              <li key={key} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-3 text-sm">
                <span className="text-ink">{label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-surface-muted">
                  <span className={`block h-full ${color}`} style={{ width: `${(n / total) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums text-ink-muted">{nf.format(n)}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">{ts.byCategory}</h2>
        <ol className="mt-4 divide-y divide-line">
          {s.byCategory.slice(0, 10).map((c) => (
            <li key={c.code} className="flex justify-between py-2 text-sm">
              <span className="text-ink">{t.categories[c.code as CategoryCode]?.title ?? c.code}</span>
              <span className="tabular-nums text-ink-muted">{nf.format(c.count)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
