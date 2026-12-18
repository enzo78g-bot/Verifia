"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/dictionaries";

type T = Dictionary["billing"];

/**
 * Ouvre Stripe Checkout (abonnement) ou le portail client Stripe.
 * Le paiement se fait entièrement chez Stripe ; rien n'est simulé ici.
 */
export function BillingButton({
  t,
  kind,
  plan,
  orgId,
  locale,
  label,
  loginHref,
  variant = "primary",
}: {
  t: T;
  kind: "checkout" | "portal";
  plan?: "premium" | "pro";
  orgId?: string;
  locale: "fr" | "en";
  label: string;
  loginHref?: string;
  variant?: "primary" | "secondary";
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/billing/${kind}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan, orgId, locale }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && loginHref) {
        window.location.href = loginHref;
        return;
      }
      if (!res.ok || typeof data.url !== "string" || !data.url.startsWith("https://")) {
        setError((t.errors as Record<string, string>)[data.error] ?? t.errors.generic);
        setBusy(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError(t.errors.generic);
      setBusy(false);
    }
  }

  return (
    <div>
      <Button variant={variant} onClick={go} disabled={busy} aria-busy={busy} className="w-full sm:w-auto">
        {busy ? (
          <>
            <LoaderCircle aria-hidden className="size-4 animate-spin" /> {t.redirecting}
          </>
        ) : (
          label
        )}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-risk-high">
          {error}
        </p>
      )}
    </div>
  );
}
