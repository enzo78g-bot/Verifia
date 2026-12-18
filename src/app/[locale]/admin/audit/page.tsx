import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireStaff } from "@/lib/admin/auth";
import { listAudit } from "@/lib/admin/data";
import { Skeleton } from "@/components/account/skeleton";

export default function AuditPage() {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <Audit />
    </Suspense>
  );
}

async function Audit() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  await requireStaff(locale, "admin");
  const rows = await listAudit();
  const ta = t.admin.audit;
  if (rows.length === 0) return <p className="text-sm text-ink-muted">{ta.empty}</p>;
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { dateStyle: "short", timeStyle: "medium" });
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b border-line text-ink-muted">
          <tr>
            <th className="px-4 py-3 font-medium">{ta.date}</th>
            <th className="px-4 py-3 font-medium">{ta.action}</th>
            <th className="px-4 py-3 font-medium">{ta.target}</th>
            <th className="px-4 py-3 font-medium">{ta.actor}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line font-mono text-xs">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-2 text-ink-muted">{dateFmt.format(new Date(r.created_at))}</td>
              <td className="px-4 py-2 text-ink">{r.action}</td>
              <td className="px-4 py-2 text-ink-muted">
                {r.target_type} {r.target_id?.slice(0, 8)}
              </td>
              <td className="px-4 py-2 text-ink-muted">{r.actor_id?.slice(0, 8) ?? ta.system}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
