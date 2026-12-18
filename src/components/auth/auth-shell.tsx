import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";
import { ButtonLink } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";

/** Cadre commun des pages de connexion. Affiche un avis clair si les comptes ne sont pas activés. */
export function AuthShell({
  title,
  intro,
  t,
  locale,
  children,
}: {
  title: string;
  intro?: string;
  t: Dictionary["auth"];
  locale: Locale;
  children: React.ReactNode;
}) {
  const enabled = isSupabaseConfigured();
  return (
    <Container className="flex max-w-md flex-col py-16 sm:py-24">
      <h1 className="text-center text-3xl font-semibold tracking-tight text-ink">{title}</h1>
      {intro && enabled && <p className="mt-3 text-center text-ink-muted">{intro}</p>}
      <div className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        {enabled ? (
          children
        ) : (
          <>
            <Notice>{t.unavailable}</Notice>
            <ButtonLink href={`/${locale}`} variant="secondary" className="mt-6 w-full">
              {t.back}
            </ButtonLink>
          </>
        )}
      </div>
    </Container>
  );
}
