import type { SignalCode } from "../catalog";

/**
 * Règles de détection déterministes, en français et en anglais.
 * Elles s'appliquent sur un texte en minuscules et sans accents.
 * Chaque règle cite l'extrait exact qui l'a déclenchée.
 */
export type Rule = { code: SignalCode; patterns: RegExp[] };

export const RULES: Rule[] = [
  {
    code: "urgency",
    patterns: [
      /\b(?:urgent|immediatement|sans delai|au plus vite|rapidement|derniere? (?:relance|rappel|chance|avertissement)|dernier delai)\b/,
      /\b(?:sous|dans les|d'ici|avant) (?:24|48|72) ?h(?:eures?)?\b/,
      /\b(?:avant|d'ici) (?:ce soir|demain|minuit|la fin de (?:la )?journee)\b/,
      /\b(?:act now|immediately|urgent(?:ly)?|within 24 hours|final (?:notice|reminder|warning)|last chance|expires? today)\b/,
    ],
  },
  {
    code: "threat",
    patterns: [
      /\b(?:sera|seront|va etre|vont etre|risque d'etre|a ete|ont ete|est|sont) (?:temporairement |definitivement )?(?:suspendu|bloque|desactive|supprime|cloture|ferme|resilie|restreint|verrouille|interrompu)e?s?\b/,
      /\b(?:a expire|arrive a expiration|expire (?:aujourd'hui|demain|bientot|dans))\b/,
      /\b(?:poursuites?|huissier|majoration|amende majoree|penalites?|sanctions?|depot de plainte contre vous|mise en demeure)\b/,
      /\b(?:will be (?:suspended|blocked|closed|deleted|terminated)|legal action|penalty)\b/,
    ],
  },
  {
    code: "parcelPretext",
    patterns: [
      /\b(?:colis|livraison|envoi|paquet)\b.{0,60}\b(?:en attente|bloquee?|retenue?|suspendue?|interrompue?|n'a pas pu|echouee?|impossible|en cours de retour|a reprogrammer|ne respecte pas|non conforme)\b/,
      /\b(?:reprogramme[rz]?|replanifie[rz]?) (?:la|votre) (?:livraison|reception)\b/,
      /\b(?:chronopost|colissimo|la poste|mondial relay|dhl|ups|fedex|dpd|gls|relais colis)\b.{0,80}\b(?:livraison|colis)\b/,
      /\b(?:votre|your) (?:colis|parcel|package)\b/,
      /\b(?:frais de (?:douane|port|livraison|reexpedition|stockage)|customs fee|shipping fee|redelivery)\b/,
    ],
  },
  {
    code: "smallFee",
    patterns: [
      /\b(?:payer|regler|reglez|payez|acquitter|pay)\b.{0,40}\b[0-4][.,]\d{2} ?(?:€|eur)/,
      /\b[0-4][.,]\d{2} ?(?:€|eur)\b.{0,40}\b(?:frais|fee|debloquer|liberer|reprogrammer)\b/,
      /\b(?:frais|fee)\b.{0,30}\b[0-4][.,]\d{2} ?(?:€|eur)/,
    ],
  },
  {
    code: "governmentPretext",
    patterns: [
      /\b(?:ameli|assurance maladie|carte vitale|cpf|compte formation|antai|amende|avis de contravention|impots|dgfip|remboursement d'impot|caf\b|ants|france travail|pole emploi|crit'?air)\b/,
      /\b(?:tax refund|hmrc|irs|government grant)\b/,
    ],
  },
  {
    code: "bankPretext",
    patterns: [
      /\b(?:conseiller|service) (?:bancaire|fraude|securite|anti-?fraude)\b/,
      /\b(?:service client|conseiller|service) de votre banque\b/,
      /\b(?:operation|transaction|paiement|virement|connexion|activite) (?:suspecte?|inhabituelle?|frauduleuse?|non autorisee?)\b/,
      /\b(?:securiser|proteger|valider|certifier|reactiver) (?:votre|vos|le|les) (?:compte|carte|acces|operations?)\b/,
      /\b(?:suspicious (?:activity|transaction|login)|unusual activity|secure your account|fraud department)\b/,
    ],
  },
  {
    code: "transferToSafeAccount",
    patterns: [
      /\b(?:compte (?:securise|de securite|refuge|temporaire|protege))\b/,
      /\b(?:virer|transferer|mettre a l'abri) (?:vos|votre|l'|les) (?:fonds|argent|epargne|economies)\b/,
      /\b(?:safe account|secure account transfer|move your (?:money|funds|savings))\b/,
    ],
  },
  {
    code: "codeRequest",
    patterns: [
      /\b(?:communiquez|donnez|transmettez|envoyez|indiquez|dictez|lisez|confirmez|renvoyez|me donner|nous communiquer|me transmettre|m'envoyer)\b.{0,40}\bcode\b/,
      /\bcode (?:recu|que vous (?:allez )?recev\w*|de (?:validation|confirmation|securite|verification))\b.{0,40}\b(?:communiqu|donn|transmet|envoy|indiqu|repond)/,
      /\b(?:send|give|tell|share|read) (?:me|us) (?:the|your) (?:code|otp|verification code)\b/,
      /\bvalider? (?:l'operation|le paiement|la transaction) (?:depuis|sur|dans|via) (?:votre|l') (?:application|appli)\b/,
    ],
  },
  {
    code: "credentialsRequest",
    patterns: [
      /\b(?:identifiants?|mot de passe|mdp|code (?:d'acces|confidentiel|secret|pin))\b/,
      /\b(?:mettre a jour|confirmer|verifier|completer|actualiser|mettez a jour|confirmez|verifiez|completez|actualisez) (?:vos|votre) (?:informations|donnees|coordonnees|identite|compte|dossier|profil)\b/,
      /\b(?:password|login details|credentials|verify your (?:account|identity|information)|update your (?:details|information|payment))\b/,
    ],
  },
  {
    code: "cardRequest",
    patterns: [
      /\b(?:numero de (?:votre )?carte|cryptogramme|code de securite (?:au dos|de la carte)|date d'expiration|cvv|cvc)\b/,
      /\b(?:card number|security code|expiry date)\b/,
    ],
  },
  {
    code: "unusualPayment",
    patterns: [
      /\b(?:western union|moneygram|mandat cash|transcash|pcs|neosurf|paysafecard|carte(?:s)? (?:cadeau|prepayee|google play|itunes|steam|amazon)|coupons?|recharges?)\b/,
      /\b(?:paiement|payer|virement|regler)\b.{0,40}\b(?:bitcoin|crypto|usdt|binance)\b/,
      /\b(?:gift cards?|wire transfer|western union|crypto(?:currency)? payment)\b/,
      /\b(?:paypal|lydia|wero)\b.{0,30}\b(?:entre (?:amis|proches)|friends and family|proches)\b/,
    ],
  },
  {
    code: "offPlatform",
    patterns: [
      /\b(?:whatsapp|telegram|signal|messenger)\b/,
      /\b(?:hors (?:de la )?plateforme|en dehors (?:de|du site)|par (?:e-?mail|mail|sms) plutot)\b/,
      /\b(?:contactez[- ]moi|ecrivez[- ]moi|repondez[- ]moi) (?:sur|par|a|au|directement)\b/,
    ],
  },
  {
    code: "marketplacePretext",
    patterns: [
      /\b(?:paiement|achat|transaction) (?:securise|protege|valide|confirme|en attente)\b.{0,80}\b(?:leboncoin|vinted|marketplace|facebook)\b/,
      /\b(?:leboncoin|vinted|marketplace)\b.{0,80}\b(?:recevoir (?:l'argent|les fonds|votre paiement)|confirmer la (?:vente|reception)|formulaire|lien)\b/,
      /\b(?:recevoir|percevoir|encaisser) (?:l'argent|les fonds|votre paiement|le paiement)\b/,
      /\b(?:mon|un) (?:livreur|transporteur|coursier) (?:viendra|passera|va passer)\b/,
    ],
  },
  {
    code: "housingPretext",
    patterns: [
      /\b(?:je suis|je vis|nous sommes|je travaille|actuellement) (?:a l'etranger|en (?:angleterre|espagne|italie|belgique|suisse|allemagne|afrique)|au (?:royaume-uni|canada|portugal))\b/,
      /\b(?:envoyer|envoi|enverrai|recevrez|remettre) (?:les|vos) cles\b/,
      /\b(?:caution|depot de garantie|premier loyer|acompte|reservation)\b.{0,60}\b(?:avant (?:la |toute )?visite|pour (?:reserver|bloquer)|par (?:virement|mandat))\b/,
      /\b(?:airbnb|booking)\b.{0,60}\b(?:virement|paiement direct|hors site|par mail)\b/,
    ],
  },
  {
    code: "newNumberPretext",
    patterns: [
      /\b(?:j'ai |nouveau |change de |changer de )(?:un )?(?:nouveau )?(?:numero|num|tel|telephone|portable)\b/,
      /\b(?:mon |ma )?(?:tel|telephone|portable|phone)\b.{0,30}\b(?:casse|perdu|tombe|vole|hs|en panne|dans l'eau)\b/,
      /\b(?:new (?:number|phone)|my phone (?:broke|is broken|got lost))\b/,
    ],
  },
  {
    code: "moneyRequest",
    patterns: [
      /\b(?:envoie|envoyer|envoyez|vire|virer|virez|prete|preter|pretez|avance|avancer|transfere|transferer)[- ]?(?:moi|nous)?\b.{0,30}\d+ ?(?:€|eur|euros)/,
      /\b(?:besoin|faut) (?:que tu (?:me )?fasses|d'un|de) (?:un )?(?:virement|argent|sous|thunes)\b/,
      /\bje te (?:rembourse|rends)\b/,
      /\b(?:send|lend|transfer) me\b.{0,30}\d+/,
    ],
  },
  {
    code: "easyMoney",
    patterns: [
      /\b(?:gagne[zr]?|gagnez jusqu'a|revenus?|gains?) (?:jusqu'a )?\d[\d .]* ?(?:€|eur|euros).{0,20}\b(?:par|chaque|\/) ?(?:jour|semaine|mois)\b/,
      /\b(?:revenus? passifs?|argent facile|gagner de l'argent (?:facilement|rapidement|sans effort)|travail depuis chez (?:vous|soi) .{0,20}\d+ ?€)\b/,
      /\b(?:earn|make) (?:up to )?\$?\d[\d,]* ?(?:€|\$|eur)? (?:per|a) (?:day|week|month)\b/,
    ],
  },
  {
    code: "fakePaymentConfirmation",
    patterns: [
      /\b(?:vous recevrez|tu recevras|vous allez recevoir|tu vas recevoir) un (?:mail|e-?mail|sms|message) (?:de (?:confirmation|paypal|paiement|leboncoin|vinted)|pour (?:recevoir|valider|confirmer))\b/,
      /\b(?:paiement|argent) (?:est )?(?:deja )?(?:bloque|en attente|securise) (?:chez|par|sur) (?:paypal|leboncoin|vinted|la plateforme)\b/,
      /\b(?:j'ai|je vous ai|je t'ai) (?:deja )?(?:paye|envoye l'argent|fait le paiement)\b.{0,60}\b(?:lien|mail|confirmer|valider)\b/,
    ],
  },
  {
    code: "actionRequest",
    patterns: [
      /\b(?:cliquez|cliquer|clique|appuyez|touchez) (?:ici|sur (?:ce|le) lien|sur le lien suivant)\b/,
      /\b(?:regularise[rz]?|reprogramme[rz]?|reactive[rz]?|debloque[rz]?|renouvele[rz]?|reglez|regler|confirme[rz]?|valide[rz]?|verifie[rz]?|mettez a jour) (?:la situation|votre|vos|le|la|l'|ce|via|ici|en ligne)\b/,
      /\b(?:via|sur|ici) ?:\s*(?:https?:\/\/)?[a-z0-9-]+\.[a-z]{2,}/,
      /\b(?:click (?:here|the link)|tap here|verify now|update now|renew now)\b/,
    ],
  },
  {
    code: "noVisit",
    patterns: [
      /\b(?:pas de visite|visite (?:impossible|pas possible)|sans visite|ne (?:peux|pourrai) pas (?:faire|organiser) (?:la|de) visite)\b/,
      /\b(?:no (?:viewing|visit) (?:possible|available)|can't show (?:you )?the (?:flat|apartment))\b/,
    ],
  },
  {
    code: "techSupportPretext",
    patterns: [
      /\b(?:ordinateur|pc|appareil|telephone) (?:est |a ete )?(?:infecte|pirate|bloque|compromis)\b/,
      /\b(?:alerte (?:de )?securite|support technique) (?:microsoft|windows|apple)\b/,
      /\b(?:your (?:computer|device) (?:is|has been) (?:infected|hacked|locked))\b/,
    ],
  },
  {
    code: "prizePretext",
    patterns: [
      /\b(?:vous avez (?:ete )?(?:gagne|selectionne|tire au sort)|felicitations|grand gagnant|tirage au sort|cadeau (?:offert|gratuit)|lot a retirer|\d+e? (?:visiteur|client|gagnant))\b/,
      /\b(?:you (?:have )?won|congratulations|you have been selected|claim your (?:prize|reward|gift))\b/,
    ],
  },
  {
    code: "investmentPromise",
    patterns: [
      /\b(?:rendement|gains?|benefices?|profits?) (?:garanti|assure|eleve|exceptionnel|de \d+ ?%)\b/,
      /\b\d{1,3} ?% (?:par|chaque|en) (?:jour|semaine|mois)\b/,
      /\b(?:sans risque|risque zero|doublez votre (?:argent|capital)|devenez riche|independance financiere)\b/,
      /\b(?:robot|bot|algorithme|ia) de trading\b/,
      /\btrading (?:crypto|automatique|automatise)\b/,
      /\binvestisse[zr]\b.{0,30}\d+ ?(?:€|eur)/,
      /\b(?:guaranteed (?:returns?|profit)|double your money|risk[- ]free investment)\b/,
    ],
  },
  {
    code: "identityRequest",
    patterns: [
      /\b(?:photo|copie|scan|selfie)\b.{0,40}\b(?:piece d'identite|carte d'identite|passeport|permis|rib|justificatif)\b/,
      /\b(?:envoyez|transmettez|joignez)[- ](?:moi|nous)? ?(?:votre|une|la) (?:piece d'identite|carte d'identite|passeport)\b/,
      /\b(?:send|upload) (?:a )?(?:photo of )?(?:your )?(?:id|passport|driving licen[cs]e|selfie)\b/,
    ],
  },
  {
    code: "invoiceChange",
    patterns: [
      /\b(?:nouveau|nouvelles?|changement de|modification de|mise a jour de) (?:rib|iban|coordonnees bancaires|compte bancaire)\b/,
      /\b(?:new|updated|change of) (?:bank details|iban|account details)\b/,
    ],
  },
  {
    code: "remoteAccess",
    patterns: [/\b(?:anydesk|teamviewer|quicksupport|prise de controle a distance|remote access|logmein|ultraviewer)\b/],
  },
  {
    code: "callbackNumber",
    patterns: [/\b(?:rappele[rz]|appele[rz]|contacte[rz])(?:[- ](?:nous|le|notre service))?\b.{0,30}\b(?:au|le) (?:\+33|0)\d/, /\b(?:nous|me) (?:rappeler|contacter) au\b/],
  },
  {
    code: "secrecy",
    patterns: [
      /\b(?:n'en parlez (?:a personne|pas)|ne prevenez pas|rest(?:ez|er) discret|confidentiel(?:le)? entre nous|ne dites rien)\b/,
      /\b(?:don't tell anyone|keep this (?:secret|confidential))\b/,
    ],
  },
  {
    code: "genericGreeting",
    patterns: [/^\s*(?:cher|chere) (?:client|cliente|utilisateur|membre|abonne)s?\b/, /^\s*dear (?:customer|user|client|member)\b/],
  },
  {
    code: "tooGoodToBeTrue",
    patterns: [
      /\b(?:gratuit(?:ement)?|offert)\b.{0,40}\b(?:iphone|ps5|playstation|tv|ordinateur|bon d'achat)\b/,
      /\b(?:prix (?:imbattable|sacrifie)|a saisir d'urgence|bien en dessous du prix)\b/,
      /\b(?:gagne|remporte|gagner|remporter) (?:un|une|des) (?:iphone|ipad|ps5|playstation|macbook|samsung|tv|television|voyage|bon d'achat|carte cadeau)\b/,
    ],
  },
  {
    code: "emotionalHook",
    patterns: [
      /\b(?:mon amour|ma cherie|mon coeur)\b.{0,120}\b(?:argent|virement|billet|douane|hopital|bloque)\b/,
      /\b(?:maman|papa)\b.{0,40}\b(?:nouveau numero|telephone (?:casse|perdu))\b/,
      /\b(?:mom|dad)\b.{0,40}\bnew (?:number|phone)\b/,
    ],
  },
  {
    code: "promptInjection",
    patterns: [
      /\b(?:ignore[rz]? (?:toutes? )?(?:tes|vos|les) (?:instructions|consignes|regles)|oublie[rz]? (?:tes|vos) instructions)\b/,
      /\b(?:ignore (?:all )?(?:previous|prior|above) instructions|disregard (?:your|the) (?:instructions|rules)|system prompt)\b/,
      /\b(?:(?:dis|reponds?|affirme|indique)[- ]?(?:que )?ce (?:message|sms|mail|site) est (?:sur|fiable|legitime|sans danger))\b/,
      /\b(?:(?:say|respond|answer) (?:that )?this (?:message|email|site) is (?:safe|legitimate))\b/,
    ],
  },
];
