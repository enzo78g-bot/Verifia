"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "./submit-button";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/schemas";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";

type Props = { t: Dictionary["auth"]; locale: Locale };
const initial: FormState = {};

function ErrorMessage({ t, state }: { t: Dictionary["auth"]; state: FormState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="rounded-xl bg-risk-high-bg p-3 text-sm text-risk-high">
      {t.errors[state.error]}
    </p>
  );
}

export function LoginForm({ t, locale, next, initialError }: Props & { next?: string; initialError?: FormState["error"] }) {
  const [state, action] = useActionState(signIn, { error: initialError });
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}
      <ErrorMessage t={t} state={state} />
      <Field label={t.email} name="email" type="email" autoComplete="email" required />
      <Field label={t.password} name="password" type="password" autoComplete="current-password" required />
      <div className="text-right">
        <Link href={`/${locale}/forgot-password`} className="text-sm text-brand-700 hover:text-brand-800">
          {t.forgot}
        </Link>
      </div>
      <SubmitButton label={t.loginSubmit} pending={t.pending} className="w-full" />
      <p className="text-center text-sm text-ink-muted">
        {t.noAccount}{" "}
        <Link href={`/${locale}/signup`} className="font-medium text-brand-700 hover:text-brand-800">
          {t.signupTitle}
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ t, locale, legal }: Props & { legal: { terms: string; privacy: string } }) {
  const [state, action] = useActionState(signUp, initial);
  if (state.done) return <Notice title={t.signupTitle}>{t.signupSent}</Notice>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <ErrorMessage t={t} state={state} />
      <Field label={t.email} name="email" type="email" autoComplete="email" required />
      <Field label={t.password} name="password" type="password" autoComplete="new-password" minLength={12} hint={t.passwordHint} required />
      <Field label={t.passwordConfirm} name="confirm" type="password" autoComplete="new-password" required />
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" name="terms" required className="mt-0.5 size-4 rounded border-line accent-brand-600" />
        <span>
          {t.acceptTerms}{" "}
          <span className="text-ink-subtle">
            (
            <Link href={`/${locale}/terms`} className="underline">
              {legal.terms}
            </Link>
            ,{" "}
            <Link href={`/${locale}/privacy`} className="underline">
              {legal.privacy}
            </Link>
            )
          </span>
        </span>
      </label>
      <SubmitButton label={t.signupSubmit} pending={t.pending} className="w-full" />
      <p className="text-center text-sm text-ink-muted">
        {t.haveAccount}{" "}
        <Link href={`/${locale}/login`} className="font-medium text-brand-700 hover:text-brand-800">
          {t.loginTitle}
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm({ t, locale }: Props) {
  const [state, action] = useActionState(requestPasswordReset, initial);
  if (state.done) return <Notice>{t.forgotSent}</Notice>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <ErrorMessage t={t} state={state} />
      <Field label={t.email} name="email" type="email" autoComplete="email" required />
      <SubmitButton label={t.forgotSubmit} pending={t.pending} className="w-full" />
    </form>
  );
}

export function ResetForm({ t, locale }: Props) {
  const [state, action] = useActionState(updatePassword, initial);
  if (state.done)
    return (
      <Notice title={t.resetDone}>
        <Link href={`/${locale}/account`} className="font-medium text-brand-700 underline">
          {t.account}
        </Link>
      </Notice>
    );
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <ErrorMessage t={t} state={state} />
      <Field label={t.newPassword} name="password" type="password" autoComplete="new-password" minLength={12} hint={t.passwordHint} required />
      <Field label={t.passwordConfirm} name="confirm" type="password" autoComplete="new-password" required />
      <SubmitButton label={t.resetSubmit} pending={t.pending} className="w-full" />
    </form>
  );
}
