---
tags: [verifia, securite]
---
# Sécurité

- Aucune clé dans le code ; `.env.example` sans valeur. Clé secrète Supabase, Stripe et Anthropic uniquement côté serveur.
- RLS sur toutes les tables, testé (`npm run test:db`) : isolement des utilisateurs, rôles non modifiables par soi-même, journal en ajout seul, signalements non publiables par leur auteur, compteurs de quota réservés au serveur.
- Administration : rôle lu en base à chaque page et action ; page 404 pour les autres.
- SSRF : vérification de chaque adresse IP (y compris à la connexion), ports 80/443, 5 redirections, 2 Mo, 8 s, aucun téléchargement de fichier ; désactivé par défaut.
- Fichiers : type vérifié par signature (pas par le nom), 10 Mo maximum, jamais exécutés, non conservés (seule l'empreinte l'est).
- IA : contenu traité comme une donnée, balises protégées, catalogue fermé d'indices, preuves vérifiées, gestion des refus.
- Paiement : abonnement activé seulement par webhook Stripe signé.
- Clés API et invitations : seule l'empreinte SHA-256 est stockée, affichage unique.
- Limites de débit et quotas sur l'analyse, l'assistant, l'API et les signalements.
- Redirections internes uniquement (`safeNext`).
- En-têtes : anti-clickjacking, CSP de base, HSTS, nosniff, Referrer-Policy, Permissions-Policy.
- Anonymisation des signalements avant enregistrement, aperçu montré à l'auteur, relecture en modération.
