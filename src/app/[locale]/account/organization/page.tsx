import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Users, KeyRound, BarChart3 } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/account/data";
import { listMyOrganizations, type OrgSummary } from "@/lib/org/data";
import { changeMemberRole, removeMember, revokeApiKey, revokeInvitation } from "@/lib/org/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { isBillingConfigured } from "@/server/billing/stripe";
import { Skeleton } from "@/components/account/skeleton";
import { Notice } from "@/components/ui/notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BillingButton } from "@/components/billing/billing-button";
import { ApiKeyForm, CreateOrgForm, InviteForm } from "@/components/org/org-forms";
import { href } from "@/lib/routes";
import type { Dictionary } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).org.title, robots: { index: false } };
}

export default function OrganizationPage(props: PageProps<"/[locale]/account/organization">) {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <Organizations searchParams={props.searchParams} />
    </Suspense>
  );
}

const section = "rounded-2xl border border-line bg-surface p-6";

async function Organizations({ searchParams }: { searchParams: PageProps<"/[locale]/account/organization">["searchParams"] }) {
  const [t, locale, params] = await Promise.all([getDictionary(), getLocale(), searchParams]);
  const user = await requireUser(locale);
  const available = isSupabaseConfigured() && Boolean(createAdminClient());
  const orgs = available ? await listMyOrganizations(user.id) : [];
  const invite = typeof params.invite === "string" ? params.invite : null;
  const inviteMsg = invite === "accepted" ? t.org.invite_accepted : invite === "invalid" ? t.org.invite_invalid : invite === "wrongEmail" ? t.org.invite_wrongEmail : null;

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">{t.org.title}</h1>
        <p className="mt-2 text-ink-muted">{t.org.intro}</p>
      </div>
      {inviteMsg && <Notice tone={invite === "accepted" ? "info" : "warning"}>{inviteMsg}</Notice>}
      {!available ? (
        <Notice tone="warning">{t.org.unavailable}</Notice>
      ) : (
        <>
          {orgs.length === 0 && <p className="text-sm text-ink-muted">{t.org.none}</p>}
          {orgs.map((org) => (
            <OrgCard key={org.id} org={org} t={t} locale={locale} userId={user.id} />
          ))}
          <section className={section}>
            <h2 className="mb-4 text-lg font-semibold text-ink">{t.org.createTitle}</h2>
            <CreateOrgForm t={t.org} pending={t.auth.pending} />
          </section>
        </>
      )}
    </div>
  );
}

function OrgCard({ org, t, locale, userId }: { org: OrgSummary; t: Dictionary; locale: "fr" | "en"; userId: string }) {
  const to = t.org;
  const isAdmin = org.role === "owner" || org.role === "admin";
  const pro = org.plan === "pro";
  const dateFmt = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium" });
  return (
    <section className={section}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-ink">{org.name}</h2>
        <div className="flex gap-2">
          <Badge>
            {to.yourRole} : {to.roles[org.role]}
          </Badge>
          {pro && <Badge tone="low">{to.proActive}</Badge>}
        </div>
      </div>

      {!pro && <p className="mt-3 text-sm text-ink-muted">{to.proInactive}</p>}
      {isAdmin && isBillingConfigured() && (
        <div className="mt-4">
          {pro ? (
            <BillingButton t={t.billing} kind="portal" orgId={org.id} locale={locale} label={to.manageBilling} variant="secondary" />
          ) : (
            <BillingButton t={t.billing} kind="checkout" plan="pro" orgId={org.id} locale={locale} label={to.subscribePro} />
          )}
        </div>
      )}

      {pro && (
        <div className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <BarChart3 aria-hidden className="size-4 text-brand-600" /> {to.statsTitle}
          </h3>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-surface-muted p-4">
              <dt className="text-sm text-ink-muted">{to.statsAnalyses}</dt>
              <dd className="mt-1 text-2xl font-semibold text-ink">{org.analyses30d}</dd>
            </div>
            <div className="rounded-xl bg-surface-muted p-4">
              <dt className="text-sm text-ink-muted">{to.statsHigh}</dt>
              <dd className="mt-1 text-2xl font-semibold text-risk-high">{org.highRisk30d}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="mt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Users aria-hidden className="size-4 text-brand-600" /> {to.membersTitle}
        </h3>
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
          {org.members.map((m) => {
            const self = m.userId === userId;
            const canManage = m.role !== "owner" && (org.role === "owner" || (org.role === "admin" && m.role !== "admin"));
            return (
              <li key={m.userId} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 truncate text-ink">{m.email ?? m.userId.slice(0, 8)}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {canManage && !self ? (
                    <form action={changeMemberRole} className="flex items-center gap-2">
                      <input type="hidden" name="orgId" value={org.id} />
                      <input type="hidden" name="userId" value={m.userId} />
                      <label className="sr-only" htmlFor={`r-${org.id}-${m.userId}`}>
                        {to.changeRole}
                      </label>
                      <select id={`r-${org.id}-${m.userId}`} name="role" defaultValue={m.role} className="h-8 rounded-lg border border-line bg-surface px-2 text-xs">
                        {org.role === "owner" && <option value="admin">{to.roles.admin}</option>}
                        <option value="analyst">{to.roles.analyst}</option>
                        <option value="viewer">{to.roles.viewer}</option>
                      </select>
                      <Button type="submit" size="sm" variant="ghost">
                        {to.changeRole}
                      </Button>
                    </form>
                  ) : (
                    <Badge>{to.roles[m.role]}</Badge>
                  )}
                  {((canManage && !self) || (self && m.role !== "owner")) && (
                    <form action={removeMember}>
                      <input type="hidden" name="orgId" value={org.id} />
                      <input type="hidden" name="userId" value={m.userId} />
                      <Button type="submit" size="sm" variant="ghost" className="text-risk-high">
                        {self ? to.leave : to.remove}
                      </Button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {isAdmin && pro && (
        <>
          {org.invitations.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-ink">{to.pendingTitle}</h3>
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
                {org.invitations.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="text-ink">
                      {i.email} · {to.roles[i.role]} · {to.expires} {dateFmt.format(new Date(i.expiresAt))}
                    </span>
                    <form action={revokeInvitation}>
                      <input type="hidden" name="orgId" value={org.id} />
                      <input type="hidden" name="id" value={i.id} />
                      <Button type="submit" size="sm" variant="ghost">
                        {to.revoke}
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6 rounded-xl bg-surface-muted p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">{to.inviteTitle}</h3>
            <InviteForm t={to} orgId={org.id} locale={locale} pending={t.auth.pending} canInviteAdmin={org.role === "owner"} />
          </div>

          <div className="mt-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <KeyRound aria-hidden className="size-4 text-brand-600" /> {to.keysTitle}
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              {to.keysIntro}{" "}
              <Link href={href(locale, "developers")} className="font-medium text-brand-700 underline">
                {to.docs}
              </Link>
            </p>
            {org.apiKeys.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">{to.noKeys}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
                {org.apiKeys.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="text-ink">
                      {k.name} · <code className="text-xs">{k.prefix}…</code> · {to.lastUsed} : {k.lastUsedAt ? dateFmt.format(new Date(k.lastUsedAt)) : to.never}
                    </span>
                    <form action={revokeApiKey}>
                      <input type="hidden" name="orgId" value={org.id} />
                      <input type="hidden" name="id" value={k.id} />
                      <Button type="submit" size="sm" variant="ghost" className="text-risk-high">
                        {to.revokeKey}
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 rounded-xl bg-surface-muted p-4">
              <ApiKeyForm t={to} orgId={org.id} pending={t.auth.pending} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
