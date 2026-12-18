-- Phase 4 : compteurs de quota atomiques et nettoyage des analyses anonymes.

-- Incrémente le compteur du jour (analyses) ou du mois (messages d'assistant)
-- et renvoie la nouvelle valeur. Réservé au serveur (clé secrète).
create or replace function public.increment_usage(p_subject text, p_kind text, p_user_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period date := case when p_kind = 'chat_messages' then date_trunc('month', now())::date else current_date end;
  v_value integer;
begin
  if p_kind not in ('analyses', 'chat_messages') then
    raise exception 'type de compteur inconnu';
  end if;
  insert into public.usage_counters (subject, period, analyses, chat_messages, user_id)
  values (p_subject, v_period, case when p_kind = 'analyses' then 1 else 0 end, case when p_kind = 'chat_messages' then 1 else 0 end, p_user_id)
  on conflict (subject, period) do update
    set analyses = usage_counters.analyses + case when p_kind = 'analyses' then 1 else 0 end,
        chat_messages = usage_counters.chat_messages + case when p_kind = 'chat_messages' then 1 else 0 end
  returning case when p_kind = 'analyses' then analyses else chat_messages end into v_value;
  return v_value;
end;
$$;

revoke all on function public.increment_usage(text, text, uuid) from public, anon, authenticated;

-- Supprime les analyses anonymes expirées (24 h) et les vieux compteurs.
create or replace function public.cleanup_expired()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.analyses where expires_at is not null and expires_at < now();
  delete from public.usage_counters where period < current_date - interval '400 days';
$$;

revoke all on function public.cleanup_expired() from public, anon, authenticated;

-- Planification horaire si l'extension pg_cron est disponible (Supabase la propose).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('verifia-cleanup', '17 * * * *', 'select public.cleanup_expired()');
  end if;
exception when others then
  raise notice 'pg_cron indisponible : lancer public.cleanup_expired() autrement';
end;
$$;
