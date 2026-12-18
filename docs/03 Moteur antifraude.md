---
tags: [verifia, moteur]
---
# Moteur antifraude

Code : `src/engine/`. TypeScript pur, testable sans Internet.

## Étapes
1. **Extraction** : liens, domaines, e-mails, numéros, IBAN, montants.
2. **Détecteurs** : règles FR/EN (urgence, menace, colis, petits frais, faux organisme, faux conseiller, demande de code, compte « sécurisé », paiement inhabituel, sortie de plateforme, logement sans visite, faux support, etc.) et analyse des domaines (imitation d'un site officiel, marque dans un domaine non officiel, extension à risque, lien raccourci, adresse IP, punycode).
3. **Vérifications externes** (si configurées) : âge du domaine (RDAP), messagerie (DNS), Google Web Risk, base des arnaques connues, inspection de page protégée (désactivée par défaut). Chaque vérification indisponible devient une limite affichée.
4. **IA** (si configurée) : Claude Haiku 5.5 propose des indices d'un **catalogue fermé**, chacun avec un extrait exact du texte. Un extrait introuvable dans le texte est rejeté. Les indices de l'IA comptent pour moitié.
5. **Score** : `score = 100 × (1 − Π(1 − poids suspects)) × Π(1 − poids rassurants)`, avec des planchers pour les preuves vérifiées (Web Risk ≥ 85, arnaque connue ≥ 80).
6. **Confiance** : quantité de contenu, vérifications faites, accord règles/IA. Ce n'est pas une probabilité de fraude.
7. **Catégorie** et **recommandations** selon les indices.

## Qualité mesurée
`tests/engine/fixtures.ts` : 18 arnaques et 12 messages légitimes. Résultat actuel : 0 faux négatif, 0 faux positif.
Attention : les poids ont été réglés sur ces exemples. Il faut ajouter de vrais messages (anonymisés) pour mesurer la qualité réelle.
