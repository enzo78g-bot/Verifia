---
tags: [verifia, business]
---
# Offres et paiement

| Offre | Analyses | Assistant | Autres |
| --- | --- | --- | --- |
| Sans compte | 5 par jour | non | analyse gardée 24 h |
| Gratuit | 10 par jour | non (essai réglable) | historique |
| Premium | 100 par jour | 300 messages/mois | historique complet |
| Pro | illimité | 2 000 messages/mois | équipe (25 membres), rôles, tableau de bord, API |

Les quotas sont modifiables dans la table `plans` sans redéployer.

Prix : **pas encore fixés**. Ils seront lus chez Stripe dès que les produits existent ; sinon le site affiche « Prix au lancement ».

Espace pro : créer une organisation, souscrire Pro, inviter par lien à usage unique (7 jours, même adresse e-mail), rôles propriétaire / administrateur / analyste / lecteur, clés API.

API : `POST /api/v1/analyze` avec `Authorization: Bearer vf_live_...`, 60 requêtes/minute par clé. Documentation sur `/fr/developers`.
