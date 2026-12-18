"use client";

import { useActionState, useState } from "react";
import { Copy, Check } from "lucide-react";
import { Field, inputClasses } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/auth/submit-button";
import { createApiKey, createOrganization, inviteMember, type OrgState } from "@/lib/org/actions";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";

type T = Dictionary["org"];

function ErrorLine({ t, state }: { t: T; state: OrgState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="text-sm text-risk-high">
      {t.errors[state.error] ?? t.errors.generic}
    </p>
  );
}

export function SecretBox({ value, t }: { value: string; t: T }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2 flex items-center gap-2 rounded-xl border border-line bg-surface p-2">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-1 text-xs text-ink">{value}</code>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        }}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
      >
        {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
        {copied ? t.copied : t.copy}
      </button>
    </div>
  );
}

export function CreateOrgForm({ t, pending }: { t: T; pending: string }) {
  const [state, action] = useActionState(createOrganization, {} as OrgState);
  return (
    <form action={action} className="space-y-4">
      <ErrorLine t={t} state={state} />
      <Field label={t.nameLabel} name="name" required minLength={2} maxLength={120} autoComplete="organization" />
      <SubmitButton label={t.create} pending={pending} />
    </form>
  );
}

export function InviteForm({ t, orgId, locale, pending, canInviteAdmin }: { t: T; orgId: string; locale: "fr" | "en"; pending: string; canInviteAdmin: boolean }) {
  const [state, action] = useActionState(inviteMember, {} as OrgState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orgId" value={orgId} />
      <input type="hidden" name="locale" value={locale} />
      <ErrorLine t={t} state={state} />
      {state.inviteLink && (
        <Notice>
          {t.inviteLink}
          <SecretBox value={state.inviteLink} t={t} />
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <Field label={t.emailLabel} name="email" type="email" required autoComplete="off" />
        <div>
          <label htmlFor={`role-${orgId}`} className="text-sm font-medium text-ink">
            {t.roleLabel}
          </label>
          <select id={`role-${orgId}`} name="role" defaultValue="analyst" className={cn(inputClasses, "mt-1.5")}>
            {canInviteAdmin && <option value="admin">{t.roles.admin}</option>}
            <option value="analyst">{t.roles.analyst}</option>
            <option value="viewer">{t.roles.viewer}</option>
          </select>
        </div>
      </div>
      <p className="text-xs text-ink-subtle">{t.roleHelp}</p>
      <SubmitButton label={t.invite} pending={pending} />
    </form>
  );
}

export function ApiKeyForm({ t, orgId, pending }: { t: T; orgId: string; pending: string }) {
  const [state, action] = useActionState(createApiKey, {} as OrgState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orgId" value={orgId} />
      <ErrorLine t={t} state={state} />
      {state.apiKey && (
        <Notice tone="warning">
          {t.keyCreated}
          <SecretBox value={state.apiKey} t={t} />
        </Notice>
      )}
      <Field label={t.keyName} name="name" required maxLength={80} autoComplete="off" />
      <SubmitButton label={t.createKey} pending={pending} />
    </form>
  );
}
