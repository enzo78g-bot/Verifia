# Verifia

SaaS anti-arnaque : l'utilisateur colle un SMS, un e-mail, une annonce, un lien ou une capture, et Verifia calcule un score de risque expliqué.

## État

| Phase | Contenu | État |
| --- | --- | --- |
| 1 | Analyse et architecture | Validée |
| 2 | Fondations : design system, pages, FR/EN | Terminée |
| 3 | Backend Supabase, comptes, RLS | Codée, Supabase à brancher |
| 4 | Moteur antifraude, API d'analyse, résultat | Terminée |
| 5 | Assistant IA | Terminée (clé Anthropic à ajouter) |
| 6 | Offres, Stripe, espace pro, API v1 | Codée (Stripe à configurer) |
| 7 | Signalements, modération, administration | Codée |
| 8 | Sécurité, tests, guide de déploiement | Terminée |

Pour mettre le site en ligne : voir [DEPLOIEMENT.md](DEPLOIEMENT.md).
La documentation du projet (décisions, moteur, sécurité) est dans [docs/](docs/).

## Démarrer en local

Il faut Node.js 22 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:3000
```

## Commandes utiles

```bash
npm test            # tests unitaires et moteur (Vitest), dont 30 exemples d'arnaques et de messages légitimes
npm run test:db     # migrations + tests de sécurité RLS sur un PostgreSQL local
npm run test:smoke  # vérifie les pages et l'API sur un serveur lancé (npm run build && npm start)
npm run lint        # vérification du style de code
npm run typecheck   # vérification des types
npm run build       # build de production
```

## Organisation

- `src/app/[locale]/` : les pages, en `/fr/...` et `/en/...`
- `src/components/` : composants d'interface (`ui/` pour les briques de base)
- `src/i18n/` : configuration des langues ; `messages/fr.json` et `messages/en.json` contiennent tous les textes
- `src/engine/` : le moteur antifraude (TypeScript pur, testable seul) : détecteurs, score, vérifications, IA
- `src/server/` : analyse, assistant, quotas et paiement côté serveur
- `src/lib/` : utilitaires, comptes, organisations, administration, signalements
- `src/app/api/` : `analyze`, `chat`, `billing`, `stripe/webhook`, `v1/analyze` (API publique), `org`
- `supabase/` : migrations SQL, données de départ, tests RLS
- `src/proxy.ts` : ajoute la langue dans l'adresse (`/faq` devient `/fr/faq`)
- `tests/unit/` et `tests/engine/` : tests automatiques

## Règles du projet

- Aucun texte en dur dans les composants : tout passe par `messages/*.json`. Un test vérifie que le français et l'anglais ont les mêmes clés.
- Aucune fonctionnalité factice : ce qui n'est pas encore branché l'indique clairement.
- Aucune clé secrète dans le code : voir `.env.example`.
