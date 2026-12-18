-- Tests des règles d'accès. Chaque bloc échoue bruyamment si une règle fuit.
\set ON_ERROR_STOP on
set client_min_messages = warning;

-- Données : Alice et Bob (particuliers), Carla (membre viewer de l'org d'Alice), Admin.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test'),
  ('00000000-0000-0000-0000-00000000000c', 'carla@test'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@test');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';
insert into public.organizations (id, name) values ('11111111-1111-1111-1111-111111111111', 'Agence Alice');
insert into public.organization_members values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000a', 'owner'),
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000c', 'viewer');
insert into public.analyses (id, user_id, org_id, input_type, status, score, risk_level, engine_version) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', null, 'text', 'completed', 82, 'high', 't'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'url', 'completed', 12, 'low', 't'),
  ('bbbbbbbb-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', null, 'text', 'insufficient', null, null, 't');
insert into public.analysis_signals (analysis_id, code, polarity, source, weight) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'urgency', 'suspicious', 'observed', 0.3);
insert into storage.objects (bucket_id, name) values
  ('analysis-files', '00000000-0000-0000-0000-00000000000a/aaaaaaaa-0000-0000-0000-000000000001/sms.png'),
  ('analysis-files', '00000000-0000-0000-0000-00000000000b/bbbbbbbb-0000-0000-0000-000000000001/doc.pdf');

create or replace function pg_temp.expect(label text, actual bigint, expected bigint) returns void language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'ÉCHEC % : obtenu %, attendu %', label, actual, expected;
  end if;
  raise notice 'ok  %', label;
end $$;

create or replace function pg_temp.expect_error(label text, statement text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    raise notice 'ok  % (refusé : %)', label, sqlerrm;
    return;
  end;
  raise exception 'ÉCHEC % : l''instruction aurait dû être refusée', label;
end $$;

set client_min_messages = notice;

-- Profil créé automatiquement
select pg_temp.expect('profil créé à l''inscription', (select count(*) from public.profiles), 4);

-- ===== Visiteur anonyme =====
set role anon;
select pg_temp.expect('anonyme : aucune analyse visible', (select count(*) from public.analyses), 0);
select pg_temp.expect('anonyme : catégories actives visibles', (select count(*) from public.scam_categories), 6);
select pg_temp.expect('anonyme : aucun indicateur visible', (select count(*) from public.known_indicators), 0);
select pg_temp.expect('anonyme : aucun profil visible', (select count(*) from public.profiles), 0);
reset role;

-- ===== Alice =====
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect('Alice voit ses 2 analyses', (select count(*) from public.analyses), 2);
select pg_temp.expect('Alice voit son seul profil', (select count(*) from public.profiles), 1);
select pg_temp.expect('Alice voit ses signaux', (select count(*) from public.analysis_signals), 1);
select pg_temp.expect('Alice voit son seul fichier', (select count(*) from storage.objects), 1);
select pg_temp.expect_error('Alice ne peut pas se nommer admin',
  $$update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a'$$);
select pg_temp.expect_error('Alice ne peut pas créer une analyse elle-même',
  $$insert into public.analyses (user_id, input_type, engine_version) values ('00000000-0000-0000-0000-00000000000a', 'text', 'x')$$);
update public.profiles set display_name = 'Alice' where id = auth.uid();
select pg_temp.expect('Alice peut modifier son nom', (select count(*) from public.profiles where display_name = 'Alice'), 1);

-- ===== Bob =====
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect('Bob ne voit que son analyse', (select count(*) from public.analyses), 1);
select pg_temp.expect('Bob ne voit pas les signaux d''Alice', (select count(*) from public.analysis_signals), 0);
select pg_temp.expect('Bob ne voit pas l''organisation d''Alice', (select count(*) from public.organizations), 0);
select pg_temp.expect('Bob ne voit pas le fichier d''Alice', (select count(*) from storage.objects where name like '00000000-0000-0000-0000-00000000000a/%'), 0);
delete from public.analyses where id = 'aaaaaaaa-0000-0000-0000-000000000001';
update public.profiles set display_name = 'pirate' where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.expect('la suppression par Bob n''a rien effacé', (select count(*) from public.analyses where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1);
select pg_temp.expect('Bob n''a pas modifié le profil d''Alice', (select count(*) from public.profiles where display_name = 'pirate'), 0);

-- ===== Carla, membre viewer de l'organisation =====
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select pg_temp.expect('Carla voit l''analyse partagée de l''org', (select count(*) from public.analyses), 1);
delete from public.analyses where id = 'aaaaaaaa-0000-0000-0000-000000000002';
reset role;
select pg_temp.expect('Carla (viewer) ne peut pas supprimer', (select count(*) from public.analyses where id = 'aaaaaaaa-0000-0000-0000-000000000002'), 1);

-- ===== Alice supprime son analyse =====
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
delete from public.analyses where id = 'aaaaaaaa-0000-0000-0000-000000000001';
reset role;
select pg_temp.expect('Alice a supprimé son analyse', (select count(*) from public.analyses where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0);
select pg_temp.expect('ses signaux sont partis avec', (select count(*) from public.analysis_signals), 0);

-- ===== Cohérence du score =====
select pg_temp.expect_error('score 75 avec niveau faible refusé',
  $$insert into public.analyses (user_id, input_type, status, score, risk_level, engine_version) values ('00000000-0000-0000-0000-00000000000b', 'text', 'completed', 75, 'low', 't')$$);
select pg_temp.expect_error('analyse terminée sans score refusée',
  $$insert into public.analyses (user_id, input_type, status, engine_version) values ('00000000-0000-0000-0000-00000000000b', 'text', 'completed', 't')$$);
select pg_temp.expect_error('numéro de téléphone en clair refusé',
  $$insert into public.known_indicators (kind, value, is_hashed, source) values ('phone', '0612345678', false, 'test')$$);

-- ===== Journal en ajout seul =====
insert into public.audit_logs (action) values ('test');
select pg_temp.expect_error('journal non modifiable', $$update public.audit_logs set action = 'x'$$);
select pg_temp.expect_error('journal non supprimable', $$delete from public.audit_logs$$);

-- ===== Admin =====
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select pg_temp.expect('admin voit tous les profils', (select count(*) from public.profiles), 4);
select pg_temp.expect('admin lit le journal', (select count(*) from public.audit_logs), 1);
reset role;

-- ===== Quotas (Phase 4) =====
select pg_temp.expect('compteur : 1er appel', public.increment_usage('user:test', 'analyses'), 1);
select pg_temp.expect('compteur : 2e appel', public.increment_usage('user:test', 'analyses'), 2);
select pg_temp.expect('compteur assistant séparé', public.increment_usage('user:test', 'chat_messages'), 1);
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect_error('un utilisateur ne peut pas gonfler ou remettre ses compteurs', $$select public.increment_usage('user:x', 'analyses')$$);
select pg_temp.expect_error('Alice ne peut pas publier elle-même son signalement',
  $$insert into public.community_reports (author_id, category_code, anonymized_text, status) values ('00000000-0000-0000-0000-00000000000a', 'sms', 'Votre colis est bloqué, payez les frais ici.', 'approved')$$);
insert into public.community_reports (author_id, category_code, anonymized_text) values ('00000000-0000-0000-0000-00000000000a', 'sms', 'Votre colis est bloqué, payez les frais ici.');
select pg_temp.expect_error('Alice ne peut pas approuver son propre signalement',
  $$update public.community_reports set status = 'approved' where author_id = '00000000-0000-0000-0000-00000000000a'$$);
reset role;
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
update public.community_reports set status = 'approved';
reset role;
select pg_temp.expect('Bob ne peut pas toucher au signalement d''Alice', (select count(*) from public.community_reports where status = 'pending'), 1);
set role anon;
select pg_temp.expect('un visiteur ne voit pas les signalements en attente', (select count(*) from public.community_reports), 0);
reset role;

\echo 'Tous les tests RLS sont passés.'
