# Verifia

SaaS anti-arnaque : l'utilisateur colle un SMS, un e-mail, une annonce, un lien ou une capture, et Verifia calcule un score de risque expliqué.

## État

| Phase | Contenu | État |
| --- | --- | --- |
| 1 | Analyse et architecture | Validée |
| 2 | Fondations : design system, pages, FR/EN | Terminée |
| 3 | Backend Supabase, comptes, RLS | À faire |
| 4 | Moteur antifraude | À faire |
| 5 | Assistant IA | À faire |
| 6 | Offres et paiement | À faire |
| 7 | Administration et communauté | À faire |
| 8 | Tests et lancement | À faire |

## Démarrer en local

Il faut Node.js 22 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:3000
```

## Commandes utiles

```bash
npm test         # tests unitaires (Vitest)
npm run lint     # vérification du style de code
npm run build    # build de production
```

## Organisation

- `src/app/[locale]/` : les pages, en `/fr/...` et `/en/...`
- `src/components/` : composants d'interface (`ui/` pour les briques de base)
- `src/i18n/` : configuration des langues ; `messages/fr.json` et `messages/en.json` contiennent tous les textes
- `src/lib/` : utilitaires (adresses du site, validation des saisies)
- `src/proxy.ts` : ajoute la langue dans l'adresse (`/faq` devient `/fr/faq`)
- `tests/unit/` : tests automatiques

## Règles du projet

- Aucun texte en dur dans les composants : tout passe par `messages/*.json`. Un test vérifie que le français et l'anglais ont les mêmes clés.
- Aucune fonctionnalité factice : ce qui n'est pas encore branché l'indique clairement.
- Aucune clé secrète dans le code : voir `.env.example`.
