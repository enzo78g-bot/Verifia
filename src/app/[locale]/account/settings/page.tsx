import { Suspense } from "react";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { getProfile, requireUser } from "@/lib/account/data";
import { ProfileForm, DeleteAccountForm } from "@/components/account/settings-forms";
import { Skeleton } from "@/components/account/skeleton";
import { buttonClasses } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.nav.settings, robots: { index: false } };
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton lines={6} />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  const user = await requireUser(locale);
  const profile = (await getProfile(user.id)) ?? { display_name: null, locale, keep_history: true };
  const section = "rounded-2xl border border-line bg-surface p-6";
  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">{t.account.nav.settings}</h1>
      <section className={section}>
        <h2 className="mb-4 text-lg font-semibold text-ink">{t.account.profileTitle}</h2>
        <ProfileForm t={t.account} profile={profile} pending={t.auth.pending} genericError={t.auth.errors.generic} />
      </section>
      <section className={section}>
        <h2 className="text-lg font-semibold text-ink">{t.account.dataTitle}</h2>
        <p className="mt-2 text-sm text-ink-muted">{t.account.exportBody}</p>
        {/* Lien de téléchargement classique : la route renvoie un fichier JSON. */}
        <a href="/api/account/export" className={buttonClasses("secondary", "md", "mt-4")} download>
          <Download aria-hidden className="size-4" />
          {t.account.exportButton}
        </a>
      </section>
      <section className="rounded-2xl border border-risk-high/30 bg-risk-high-bg p-6">
        <h2 className="text-lg font-semibold text-ink">{t.account.deleteTitle}</h2>
        <p className="mt-2 mb-4 text-sm text-ink-muted">{t.account.deleteBody}</p>
        <DeleteAccountForm t={t.account} locale={locale} pending={t.auth.pending} genericError={t.auth.errors.generic} />
      </section>
    </div>
  );
}
