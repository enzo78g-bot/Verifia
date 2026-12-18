import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { href } from "@/lib/routes";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";

export default async function NotFound() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <Container className="flex max-w-md flex-col items-center py-24 text-center">
      <p className="text-sm font-medium text-brand-700">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{t.notFound.title}</h1>
      <p className="mt-4 text-ink-muted">{t.notFound.body}</p>
      <ButtonLink href={href(locale, "home")} className="mt-8">
        {t.notFound.back}
      </ButtonLink>
    </Container>
  );
}
