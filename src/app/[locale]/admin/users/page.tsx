import { Suspense } from "react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireStaff } from "@/lib/admin/auth";
import { listUsers } from "@/lib/admin/data";
import { setUserRole } from "@/lib/admin/actions";
import { Skeleton } from "@/components/account/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function UsersPage() {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <Users />
    </Suspense>
  );
}

async function Users() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const me = await requireStaff(locale, "admin");
  const users = await listUsers();
  const tu = t.admin.users;
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium" });
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b border-line text-ink-muted">
          <tr>
            <th className="px-4 py-3 font-medium">{tu.email}</th>
            <th className="px-4 py-3 font-medium">{tu.created}</th>
            <th className="px-4 py-3 font-medium">{tu.confirmed}</th>
            <th className="px-4 py-3 font-medium">{tu.role}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3 text-ink">{u.email ?? u.id.slice(0, 8)}</td>
              <td className="px-4 py-3 text-ink-muted">{dateFmt.format(new Date(u.createdAt))}</td>
              <td className="px-4 py-3">{u.confirmed ? "✓" : "–"}</td>
              <td className="px-4 py-3">
                {u.id === me.id ? (
                  <Badge>
                    {tu.roles[u.role]} ({tu.self})
                  </Badge>
                ) : (
                  <form action={setUserRole} className="flex items-center gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <select name="role" defaultValue={u.role} aria-label={tu.role} className="h-8 rounded-lg border border-line bg-surface px-2 text-xs">
                      {(["user", "moderator", "admin"] as const).map((r) => (
                        <option key={r} value={r}>
                          {tu.roles[r]}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" variant="ghost">
                      {tu.save}
                    </Button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
