import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireStaff } from "@/lib/admin/auth";
import { listPendingReports } from "@/lib/admin/data";
import { moderateReport } from "@/lib/community/actions";
import { Skeleton } from "@/components/account/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { CategoryCode } from "@/engine/types";

export default function ModerationPage() {
  return (
    <Suspense fallback={<Skeleton lines={4} />}>
      <Moderation />
    </Suspense>
  );
}

async function Moderation() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  await requireStaff(locale, "moderator");
  const reports = await listPendingReports();
  const tm = t.admin.moderation;
  if (reports.length === 0) return <p className="text-sm text-ink-muted">{tm.empty}</p>;
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  return (
    <ul className="space-y-6">
      {reports.map((r) => (
        <li key={r.id} className="rounded-2xl border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="brand">{t.categories[r.category_code as CategoryCode]?.title ?? r.category_code}</Badge>
            <span className="text-xs text-ink-subtle">{dateFmt.format(new Date(r.created_at))}</span>
          </div>
          <form action={moderateReport} className="mt-4 space-y-3">
            <input type="hidden" name="id" value={r.id} />
            <label className="block text-sm font-medium text-ink">
              {tm.edit}
              <textarea name="text" defaultValue={r.anonymized_text} rows={5} maxLength={5000} className={cn(inputClasses, "mt-1.5 h-auto py-2")} />
            </label>
            <label className="block text-sm font-medium text-ink">
              {tm.reason}
              <input name="reason" maxLength={1000} className={cn(inputClasses, "mt-1.5")} />
            </label>
            <label className="flex items-center gap-3 text-sm text-ink">
              <input type="checkbox" name="addIndicators" className="size-4 accent-brand-600" />
              {tm.addIndicators}
            </label>
            <div className="flex gap-2">
              <Button type="submit" name="decision" value="approved">
                {tm.approve}
              </Button>
              <Button type="submit" name="decision" value="rejected" variant="secondary">
                {tm.reject}
              </Button>
            </div>
          </form>
        </li>
      ))}
    </ul>
  );
}
