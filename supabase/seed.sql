-- Données de référence. Rejouable sans doublon.
insert into public.scam_categories (code, names, active, sort_order) values
  ('sms',         '{"fr":"SMS frauduleux","en":"Scam text messages"}', true, 10),
  ('phishing',    '{"fr":"E-mails de phishing","en":"Phishing emails"}', true, 20),
  ('fakeSite',    '{"fr":"Faux sites Internet","en":"Fake websites"}', true, 30),
  ('marketplace', '{"fr":"Leboncoin, Vinted, Marketplace","en":"Leboncoin, Vinted, Marketplace"}', true, 40),
  ('housing',     '{"fr":"Fausses annonces immobilières","en":"Fake rental listings"}', true, 50),
  ('bank',        '{"fr":"Faux conseillers bancaires","en":"Fake bank advisers"}', true, 60),
  ('holiday',     '{"fr":"Locations saisonnières","en":"Holiday rentals"}', false, 70),
  ('phone',       '{"fr":"Faux appels","en":"Fake phone calls"}', false, 80),
  ('contest',     '{"fr":"Faux concours et cadeaux","en":"Fake contests and gifts"}', false, 90),
  ('investment',  '{"fr":"Investissements et crypto","en":"Investment and crypto"}', false, 100),
  ('romance',     '{"fr":"Arnaques sentimentales","en":"Romance scams"}', false, 110),
  ('identity',    '{"fr":"Usurpation d''identité","en":"Identity theft"}', false, 120),
  ('documents',   '{"fr":"Faux documents et factures","en":"Fake documents and invoices"}', false, 130)
on conflict (code) do update set names = excluded.names;

-- Quotas de départ (modifiables ensuite dans l'administration). Aucun prix ici.
insert into public.plans (code, daily_analyses, monthly_chat_messages, max_members, features) values
  ('free',    10,   0,    1,    '{"history": "limited", "assistant": false, "ads": true}'),
  ('premium', 100,  300,  1,    '{"history": "full", "assistant": true, "ads": false}'),
  ('pro',     null, 2000, 25,   '{"history": "shared", "assistant": true, "ads": false, "api": true}')
on conflict (code) do nothing;

-- Domaines officiels de référence (détection des imitations).
insert into public.official_domains (domain, organization_name) values
  ('ameli.fr', 'Assurance Maladie'),
  ('impots.gouv.fr', 'Direction générale des Finances publiques'),
  ('service-public.fr', 'Service Public'),
  ('antai.gouv.fr', 'Agence nationale de traitement automatisé des infractions'),
  ('moncompteformation.gouv.fr', 'Mon Compte Formation'),
  ('caf.fr', 'Caisse d''allocations familiales'),
  ('france-travail.fr', 'France Travail'),
  ('ants.gouv.fr', 'Agence nationale des titres sécurisés'),
  ('laposte.fr', 'La Poste'),
  ('colissimo.fr', 'Colissimo'),
  ('chronopost.fr', 'Chronopost'),
  ('leboncoin.fr', 'Leboncoin'),
  ('vinted.fr', 'Vinted'),
  ('edf.fr', 'EDF'),
  ('engie.fr', 'Engie')
on conflict (domain) do nothing;
