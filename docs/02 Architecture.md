---
tags: [verifia, architecture]
---
# Architecture

## Technologies
- Next.js 16.5 (App Router, rendu partiel, `proxy.ts`), React 19, TypeScript, Tailwind CSS 4.
- Textes FR/EN dans `messages/fr.json` et `messages/en.json` ; un test vérifie qu'ils ont les mêmes clés.
- Supabase : base PostgreSQL avec RLS, authentification, stockage.
- Claude Haiku 5.5 (API Anthropic) pour la lecture des messages, des captures et l'assistant.
- Stripe (Checkout, portail, webhooks), Upstash Redis (limites de débit), Google Web Risk (réputation des liens).
- Tests : Vitest (unitaires et moteur), PostgreSQL local (RLS), script de fumée (routes).

## Dossiers
- `src/app/[locale]/` : pages publiques, compte, administration.
- `src/app/api/` : `analyze`, `chat`, `billing/*`, `stripe/webhook`, `v1/analyze`, `org/invitations/accept`, `account/export`.
- `src/engine/` : moteur (voir [[03 Moteur antifraude]]).
- `src/server/` : analyse, assistant, quotas, Stripe.
- `src/lib/` : comptes, organisations, administration, signalements, utilitaires.
- `supabase/` : migrations, données de départ, tests RLS.

## Base de données (21 tables)
Profils, organisations, membres, invitations, consentements, catégories, domaines officiels, indicateurs connus, cache des vérifications, analyses, contenus analysés, indices, vérifications, messages d'assistant, signalements, décisions de modération, offres, abonnements, compteurs d'usage, clés API (hachées), journal d'audit (ajout seul).

Chaque table a des règles RLS ; les écritures sensibles passent par le serveur avec la clé secrète.
