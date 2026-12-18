"use client";

import { useActionState } from "react";
import { Field, inputClasses } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/auth/submit-button";
import { deleteAccount, updateProfile, type AccountState } from "@/lib/account/actions";
import type { Profile } from "@/lib/account/data";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

type T = Dictionary["account"];

export function ProfileForm({ t, profile, pending, genericError }: { t: T; profile: Profile; pending: string; genericError: string }) {
  const [state, action] = useActionState(updateProfile, {} as AccountState);
  return (
    <form action={action} className="space-y-4">
      {state.done && <Notice>{t.saved}</Notice>}
      {state.error && <p role="alert" className="text-sm text-risk-high">{genericError}</p>}
      <Field label={t.displayName} name="display_name" defaultValue={profile.display_name ?? ""} maxLength={80} autoComplete="nickname" />
      <div>
        <label htmlFor="pref-locale" className="text-sm font-medium text-ink">
          {t.language}
        </label>
        <select id="pref-locale" name="locale" defaultValue={profile.locale} className={cn(inputClasses, "mt-1.5")}>
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>
      </div>
      <label className="flex items-center gap-3 text-sm text-ink">
        <input type="checkbox" name="keep_history" defaultChecked={profile.keep_history} className="size-4 accent-brand-600" />
        {t.keepHistory}
      </label>
      <SubmitButton label={t.save} pending={pending} />
    </form>
  );
}

export function DeleteAccountForm({ t, locale, pending, genericError }: { t: T; locale: Locale; pending: string; genericError: string }) {
  const [state, action] = useActionState(deleteAccount, {} as AccountState);
  const message =
    state.error === "deleteMismatch" ? t.deleteMismatch : state.error === "deleteUnavailable" ? t.deleteUnavailable : state.error ? genericError : null;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {message && <p role="alert" className="text-sm text-risk-high">{message}</p>}
      <Field label={t.deleteLabel} name="confirm" autoComplete="off" placeholder={t.deleteWord} required />
      <SubmitButton label={t.deleteButton} pending={pending} className="bg-risk-high hover:bg-risk-high/90" />
    </form>
  );
}
