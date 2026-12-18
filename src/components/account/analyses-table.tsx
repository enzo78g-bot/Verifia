import { Trash2 } from "lucide-react";
import { deleteAnalysis } from "@/lib/account/actions";
import type { AnalysisRow } from "@/lib/account/data";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { RiskBadge } from "./risk-badge";
import { ConfirmSubmit } from "./confirm-submit";

export function AnalysesTable({
  rows,
  t,
  locale,
  categories,
  allowDelete = true,
}: {
  rows: AnalysisRow[];
  t: Dictionary["account"];
  locale: Locale;
  categories: Record<string, string>;
  allowDelete?: boolean;
}) {
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-surface-muted text-xs uppercase tracking-wide text-ink-subtle">
          <tr>
            <th className="px-4 py-3 font-medium">{t.table.date}</th>
            <th className="px-4 py-3 font-medium">{t.table.type}</th>
            <th className="px-4 py-3 font-medium">{t.table.category}</th>
            <th className="px-4 py-3 font-medium">{t.table.score}</th>
            <th className="px-4 py-3 font-medium">{t.table.result}</th>
            {allowDelete && <th className="px-4 py-3 font-medium sr-only">{t.table.actions}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="whitespace-nowrap px-4 py-3 text-ink">{fmt.format(new Date(row.created_at))}</td>
              <td className="px-4 py-3 text-ink-muted">{t.inputTypes[row.input_type]}</td>
              <td className="px-4 py-3 text-ink-muted">{row.category_code ? (categories[row.category_code] ?? "—") : "—"}</td>
              <td className="px-4 py-3 font-mono text-ink">{row.score ?? "—"}</td>
              <td className="px-4 py-3">
                <RiskBadge row={row} t={t} />
              </td>
              {allowDelete && (
                <td className="px-4 py-3 text-right">
                  <form action={deleteAnalysis}>
                    <input type="hidden" name="id" value={row.id} />
                    <ConfirmSubmit message={t.deleteConfirm} label={t.table.delete}>
                      <Trash2 aria-hidden className="size-4" />
                    </ConfirmSubmit>
                  </form>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
