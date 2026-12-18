"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { anonymize } from "@/engine/anonymize";
import { CATEGORY_CODES } from "@/engine/types";
import { submitReport, type ReportState } from "@/lib/community/actions";
import { SubmitButton } from "@/components/auth/submit-button";
import { Notice } from "@/components/ui/notice";
import { inputClasses } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/i18n/dictionaries";

export const REPORT_DRAFT_KEY = "vf_report_draft";

/** Formulaire de signalement avec aperçu anonymisé calculé dans le navigateur. */
export function ReportForm({ t, categories, pending }: { t: Dictionary["community"]; categories: Dictionary["categories"]; pending: string }) {
  const [state, action] = useActionState(submitReport, {} as ReportState);
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const textId = useId();
  const catId = useId();

  // Brouillon transmis depuis l'écran de résultat (stockage de session, jamais dans l'URL).
  // Lu une seule fois après le montage : sessionStorage n'existe pas côté serveur.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const draft = sessionStorage.getItem(REPORT_DRAFT_KEY);
    if (draft) {
      try {
        const parsed = JSON.parse(draft) as { text?: string; category?: string };
        if (parsed.text) setText(parsed.text.slice(0, 5000));
        if (parsed.category) setCategory(parsed.category);
      } catch {}
      sessionStorage.removeItem(REPORT_DRAFT_KEY);
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (state.done) return <Notice>{t.done}</Notice>;
  const preview = text.trim().length >= 20 ? anonymize(text) : "";

  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <p role="alert" className="text-sm text-risk-high">
          {t.errors[state.error]}
        </p>
      )}
      <div>
        <label htmlFor={textId} className="text-sm font-medium text-ink">
          {t.textLabel}
        </label>
        <textarea id={textId} name="text" rows={5} required minLength={20} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} className={cn(inputClasses, "mt-1.5 h-auto resize-y py-2")} />
      </div>
      <div>
        <label htmlFor={catId} className="text-sm font-medium text-ink">
          {t.categoryLabel}
        </label>
        <select id={catId} name="category" required value={category} onChange={(e) => setCategory(e.target.value)} className={cn(inputClasses, "mt-1.5")}>
          <option value="" disabled>
            —
          </option>
          {CATEGORY_CODES.map((code) => (
            <option key={code} value={code}>
              {categories[code].title}
            </option>
          ))}
        </select>
      </div>
      {preview && (
        <div>
          <p className="text-sm font-medium text-ink">{t.previewTitle}</p>
          <p className="mt-1.5 whitespace-pre-wrap rounded-xl bg-surface-muted p-3 text-sm text-ink-muted">{preview}</p>
        </div>
      )}
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 accent-brand-600" />
        {t.consent}
      </label>
      <SubmitButton label={t.submit} pending={pending} />
    </form>
  );
}
