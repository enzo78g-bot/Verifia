# Mettre Verifia en ligne

Ce guide suit l'ordre conseillé. Chaque service est facultatif sauf Supabase : sans lui, le site fonctionne en mode « analyse seule » (pas de comptes, d'historique, d'abonnements ni d'administration), et chaque fonction absente l'affiche clairement.

Règle d'or : **aucune clé ne va dans le code ni dans le chat**. Les clés se mettent uniquement dans les variables d'environnement de l'hébergeur (et dans `.env.local` sur votre ordinateur, fichier jamais envoyé sur GitHub).

## 1. Supabase (obligatoire pour les comptes)

1. Créez un projet sur supabase.com (région Europe, par exemple Paris ou Francfort).
2. Appliquez les migrations, dans l'ordre, depuis l'éditeur SQL ou avec la CLI Supabase (`supabase db push`) :
   - `supabase/migrations/20261218000100_initial_schema.sql`
   - `supabase/migrations/20261218000200_storage.sql`
   - `supabase/migrations/20261218000300_usage_and_cleanup.sql`
   - puis `supabase/seed.sql` (catégories, offres, domaines officiels).
3. Activez l'extension `pg_cron` (Database > Extensions) avant la 3e migration : elle supprime chaque heure les analyses anonymes de plus de 24 h.
4. Authentication > URL Configuration : mettez l'adresse du site, et ajoutez `https://VOTRE-DOMAINE/auth/confirm` aux adresses de redirection.
5. Authentication > Email Templates : remplacez le lien des modèles par
   - « Confirm signup » : `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email`
   - « Reset password » : `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`
   (le site fournit déjà l'adresse `/auth/confirm?next=...` dans `RedirectTo`).
6. Récupérez dans Project Settings > API : l'URL, la clé publiable et la clé secrète.
7. Pour vous nommer administrateur, après votre inscription, exécutez dans l'éditeur SQL :
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'VOTRE@EMAIL');`

Attention : l'offre gratuite de Supabase met le projet en pause après 7 jours sans activité.

## 2. Hébergement (Vercel)

1. Importez le dépôt GitHub dans Vercel.
2. Ajoutez les variables d'environnement (liste complète dans `.env.example`). `NEXT_PUBLIC_SITE_URL` est **obligatoire** en production (liens des e-mails, retours de paiement, invitations).
3. Après chaque changement de variable, redéployez : certaines pages sont générées au moment du build.

L'offre gratuite Hobby de Vercel est réservée à un usage non commercial : passez à Pro (20 $/mois par membre) avant d'encaisser des paiements.

## 3. IA (Anthropic)

`ANTHROPIC_API_KEY` active : la lecture par l'IA des messages (Claude Haiku 5.5), la lecture des captures d'écran et l'assistant. Sans clé, l'analyse fonctionne avec les règles seules et l'indique dans les limites. Coût moyen estimé : environ 0,002 $ par analyse.

`ASSISTANT_FREE_MESSAGES` permet d'offrir quelques messages d'assistant par mois aux comptes gratuits (0 par défaut).

## 4. Vérifications externes

- `GOOGLE_WEB_RISK_API_KEY` : réputation des liens (Google Cloud, API Web Risk ; 100 000 vérifications gratuites par mois). Ne pas utiliser Safe Browsing, réservé à un usage non commercial.
- L'âge des domaines (RDAP) et les serveurs de messagerie (DNS) fonctionnent sans clé.
- `PAGE_INSPECTION=on` ouvre les pages web analysées, avec protections SSRF (adresses privées bloquées, 5 redirections, 2 Mo, 8 s). À n'activer que sur une fonction serveur isolée, sans accès à des ressources internes.

## 5. Limitation de débit (Upstash)

Sans Upstash, les limites sont comptées dans la mémoire de chaque instance du serveur : suffisant en test, pas en production. Créez une base Redis sur upstash.com et renseignez `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN`.

## 6. Paiement (Stripe)

1. Créez deux produits avec un prix mensuel récurrent : Premium et Professionnel. Copiez leurs identifiants `price_...` dans `STRIPE_PRICE_PREMIUM` et `STRIPE_PRICE_PRO`. Les prix affichés sur le site sont lus chez Stripe.
2. Developers > Webhooks : ajoutez `https://VOTRE-DOMAINE/api/stripe/webhook` avec les événements `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`. Copiez le secret de signature dans `STRIPE_WEBHOOK_SECRET`.
3. Settings > Billing > Customer portal : activez le portail (résiliation, moyen de paiement, factures).
4. Testez d'abord en mode test (clés `sk_test_...`) avec la carte 4242 4242 4242 4242.

Un abonnement n'est jamais activé par le site lui-même : seul un webhook signé par Stripe le fait.

## 7. Avant le lancement public

- Compléter les mentions légales, la politique de confidentialité et les CGU (passages « [à compléter] ») avec la structure juridique choisie. La politique de confidentialité doit notamment indiquer : le texte analysé est conservé 24 h sans compte, et dans l'historique avec un compte (supprimable) ; les captures ne sont pas conservées, seule leur empreinte l'est ; les contenus sont envoyés à Anthropic pour l'analyse IA et ne servent pas à entraîner des modèles ; les signalements publiés sont anonymisés.
- Passer le dépôt GitHub en privé.
- Lancer `npm run test:db`, puis `npm run build && npm start` et `npm run test:smoke`.
- Créer un compte administrateur et un compte modérateur.

## Coûts mensuels indicatifs

| Étape | Services | Coût |
| --- | --- | --- |
| Développement | Supabase Free, Vercel Hobby, IA à l'usage | ~2 $ |
| Bêta (≈1 000 analyses) | idem | ~4 $ |
| Lancement commercial | Supabase Pro 25 $, Vercel Pro 20 $, IA, Upstash | ~66 $ |
