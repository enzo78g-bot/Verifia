---
tags: [verifia, specs]
---
# Cahier des charges (résumé)

- Analyse de texte, SMS, e-mail, capture, PDF et lien, avec ou sans compte.
- Résultat : score 0 à 100, niveau (0-30 faible, 31-69 modéré, 70-100 élevé), indice de confiance (jamais présenté comme une probabilité de fraude), éléments suspects et rassurants, explication, limites, recommandations. Statut « Analyse insuffisante » si le contenu ne suffit pas.
- Le score vient d'une logique documentée, pas d'un choix de l'IA. Séparer ce qui est observé, vérifié par une source externe, supposé par l'IA.
- Assistant IA après l'analyse, qui n'invente jamais de vérification et résiste aux instructions cachées dans les contenus.
- Comptes, historique, export et suppression des données.
- Signalements communautaires anonymisés et modérés : jamais de numéros, adresses, coordonnées bancaires ou conversations privées publiés.
- Espace pro multi-utilisateurs avec rôles, et API.
- Offres Gratuit, Premium, Pro avec Stripe. Ne jamais simuler un paiement.
- Français et anglais, textes centralisés.
- Sécurité : aucune clé dans le code, protection SSRF, ne jamais exécuter un contenu téléchargé, un certificat HTTPS ne prouve pas la fiabilité.
- Qualité : aucun bouton décoratif, aucun résultat ou chiffre inventé, aucune fonctionnalité annoncée mais absente ; si un service n'est pas configuré, l'afficher.
- Budget services visé : environ 30 €/mois au départ, sans sacrifier la sécurité.
- 8 phases, chacune validée avant la suivante (Enzo a ensuite demandé d'enchaîner toutes les phases).

Voir [[02 Architecture]] et [[06 Journal des phases]].
