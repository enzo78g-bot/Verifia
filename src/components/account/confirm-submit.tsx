"use client";

import { useFormStatus } from "react-dom";

/** Bouton de suppression qui demande confirmation avant d'envoyer le formulaire. */
export function ConfirmSubmit({ message, label, children }: { message: string; label: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className="rounded-lg p-2 text-ink-subtle transition-colors hover:bg-risk-high-bg hover:text-risk-high disabled:opacity-50"
    >
      {children}
    </button>
  );
}
