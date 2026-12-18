-- =====================================================================
-- Verifia : schéma initial
-- Règle d'or : RLS activé sur chaque table. Par défaut personne ne lit
-- rien ; chaque politique ouvre un accès précis. Le serveur (clé
-- service_role) contourne RLS et effectue les écritures sensibles.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.app_role as enum ('user', 'moderator', 'admin');
create type public.org_role as enum ('owner', 'admin', 'analyst', 'viewer');
create type public.consent_type as enum ('terms', 'privacy', 'community_database', 'advertising');
create type public.input_type as enum ('text', 'url', 'image', 'pdf');
create type public.analysis_status as enum ('pending', 'completed', 'insufficient', 'failed');
create type public.risk_level as enum ('low', 'moderate', 'high');
create type public.signal_source as enum ('observed', 'verified', 'ai_hypothesis');
create type public.signal_polarity as enum ('suspicious', 'reassuring');
create type public.check_status as enum ('ok', 'unavailable', 'not_applicable', 'failed');
create type public.chat_role as enum ('user', 'assistant');
create type public.indicator_kind as enum ('domain', 'url', 'phone', 'iban', 'email', 'text_pattern');
create type public.report_status as enum ('pending', 'approved', 'rejected', 'withdrawn');
create type public.plan_code as enum ('free', 'premium', 'pro');

-- Met à jour automatiquement la colonne updated_at.
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Comptes
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  country text not null default 'FR' check (country ~ '^[A-Z]{2}$'),
  role public.app_role not null default 'user',
  keep_history boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Crée le profil à l'inscription.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, locale)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'locale' in ('fr', 'en') then new.raw_user_meta_data ->> 'locale' else 'fr' end
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fonctions d'autorisation (security definer : évitent la récursion RLS).
create function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user'::public.app_role);
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_app_role() = 'admin';
$$;

create function public.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_app_role() in ('moderator', 'admin');
$$;

-- ---------------------------------------------------------------------
-- Organisations (espace professionnel, multi-tenant)
-- ---------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger organizations_touch before update on public.organizations
  for each row execute function public.touch_updated_at();

create table public.organization_members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.org_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);

create function public.org_role_of(target_org uuid) returns public.org_role
language sql stable security definer set search_path = '' as $$
  select role from public.organization_members where org_id = target_org and user_id = auth.uid();
$$;

create function public.is_org_member(target_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.org_role_of(target_org) is not null;
$$;

create function public.is_org_admin(target_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.org_role_of(target_org) in ('owner', 'admin');
$$;

create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  role public.org_role not null default 'viewer' check (role <> 'owner'),
  token_hash text not null unique,
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type public.consent_type not null,
  version text not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create index consents_user_idx on public.consents (user_id, type);

-- ---------------------------------------------------------------------
-- Référentiel antifraude
-- ---------------------------------------------------------------------
create table public.scam_categories (
  code text primary key check (code ~ '^[a-z][a-zA-Z]*$'),
  names jsonb not null,             -- {"fr": "...", "en": "..."}
  active boolean not null default true,
  sort_order smallint not null default 100,
  created_at timestamptz not null default now()
);

create table public.official_domains (
  domain text primary key check (domain = lower(domain)),
  organization_name text not null,
  country text not null default 'FR',
  created_at timestamptz not null default now()
);

create table public.known_indicators (
  id uuid primary key default gen_random_uuid(),
  kind public.indicator_kind not null,
  -- Domaines et URL en clair ; numéros, IBAN et e-mails uniquement hachés (SHA-256).
  value text not null,
  is_hashed boolean not null,
  category_code text references public.scam_categories (code),
  source text not null,
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  unique (kind, value),
  check (is_hashed or kind in ('domain', 'url', 'text_pattern'))
);

create table public.url_check_cache (
  domain text primary key,
  results jsonb not null,
  checked_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- ---------------------------------------------------------------------
-- Analyses
-- ---------------------------------------------------------------------
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  org_id uuid references public.organizations (id) on delete cascade,
  -- Visiteur sans compte : empreinte d'un identifiant de session signé.
  anon_session_hash text,
  input_type public.input_type not null,
  category_code text references public.scam_categories (code),
  status public.analysis_status not null default 'pending',
  score smallint check (score between 0 and 100),
  risk_level public.risk_level,
  confidence smallint check (confidence between 0 and 100),
  summary text,
  limitations text[] not null default '{}',
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  engine_version text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  expires_at timestamptz,          -- rempli pour les analyses anonymes (24 h)
  created_at timestamptz not null default now(),
  check (num_nonnulls(user_id, anon_session_hash) = 1),
  check (org_id is null or user_id is not null),
  check ((status = 'completed') = (score is not null)),
  check (score is null or risk_level = case when score <= 30 then 'low'::public.risk_level
                                            when score <= 69 then 'moderate'::public.risk_level
                                            else 'high'::public.risk_level end)
);
create index analyses_user_idx on public.analyses (user_id, created_at desc);
create index analyses_org_idx on public.analyses (org_id, created_at desc) where org_id is not null;
create index analyses_expiry_idx on public.analyses (expires_at) where expires_at is not null;

-- Accès en lecture à une analyse : son auteur, ou un membre de son organisation.
create function public.can_read_analysis(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.analyses a
    where a.id = target
      and (a.user_id = auth.uid() or (a.org_id is not null and public.is_org_member(a.org_id)))
  );
$$;

create table public.analysis_inputs (
  analysis_id uuid primary key references public.analyses (id) on delete cascade,
  text_content text check (char_length(text_content) <= 10000),
  url text check (char_length(url) <= 2048),
  storage_path text,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  mime_type text,
  size_bytes integer check (size_bytes between 0 and 10485760),
  created_at timestamptz not null default now()
);
create index analysis_inputs_sha_idx on public.analysis_inputs (sha256);

create table public.analysis_signals (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  code text not null,
  polarity public.signal_polarity not null,
  source public.signal_source not null,
  weight numeric(4, 3) not null check (weight between 0 and 1),
  evidence text check (char_length(evidence) <= 1000),
  created_at timestamptz not null default now()
);
create index analysis_signals_analysis_idx on public.analysis_signals (analysis_id);

create table public.analysis_checks (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  check_code text not null,
  status public.check_status not null,
  result jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index analysis_checks_analysis_idx on public.analysis_checks (analysis_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  role public.chat_role not null,
  content text not null check (char_length(content) <= 8000),
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);
create index chat_messages_analysis_idx on public.chat_messages (analysis_id, created_at);

-- ---------------------------------------------------------------------
-- Communauté
-- ---------------------------------------------------------------------
create table public.community_reports (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users (id) on delete set null,
  category_code text not null references public.scam_categories (code),
  anonymized_text text not null check (char_length(anonymized_text) between 20 and 5000),
  status public.report_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger community_reports_touch before update on public.community_reports
  for each row execute function public.touch_updated_at();

create table public.moderation_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.community_reports (id) on delete cascade,
  moderator_id uuid references auth.users (id) on delete set null,
  decision public.report_status not null,
  reason text check (char_length(reason) <= 1000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Offres, quotas, API
-- ---------------------------------------------------------------------
create table public.plans (
  code public.plan_code primary key,
  -- Quotas modifiables sans redéployer. null = illimité.
  daily_analyses integer check (daily_analyses >= 0),
  monthly_chat_messages integer check (monthly_chat_messages >= 0),
  max_members integer check (max_members >= 1),
  features jsonb not null default '{}',
  stripe_price_id text,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create trigger plans_touch before update on public.plans
  for each row execute function public.touch_updated_at();

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  org_id uuid references public.organizations (id) on delete cascade,
  plan public.plan_code not null references public.plans (code),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(user_id, org_id) = 1)
);
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

create table public.usage_counters (
  subject text not null,             -- 'user:<uuid>', 'org:<uuid>' ou 'anon:<hash>'
  period date not null,
  analyses integer not null default 0,
  chat_messages integer not null default 0,
  user_id uuid references auth.users (id) on delete cascade,
  primary key (subject, period)
);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  prefix text not null,               -- partie visible, ex. vf_live_ab12
  key_hash text not null unique,      -- la clé complète n'est jamais stockée
  scopes text[] not null default '{analyze}',
  created_by uuid references auth.users (id) on delete set null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target_type text,
  target_id text,
  ip_prefix text,                     -- IP tronquée, jamais complète
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Le journal est en ajout seul, même pour le serveur.
create function public.forbid_change() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_logs est en ajout seul';
end;
$$;
create trigger audit_logs_append_only before update or delete on public.audit_logs
  for each row execute function public.forbid_change();

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.consents enable row level security;
alter table public.scam_categories enable row level security;
alter table public.official_domains enable row level security;
alter table public.known_indicators enable row level security;
alter table public.url_check_cache enable row level security;
alter table public.analyses enable row level security;
alter table public.analysis_inputs enable row level security;
alter table public.analysis_signals enable row level security;
alter table public.analysis_checks enable row level security;
alter table public.chat_messages enable row level security;
alter table public.community_reports enable row level security;
alter table public.moderation_events enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_counters enable row level security;
alter table public.api_keys enable row level security;
alter table public.audit_logs enable row level security;

-- Profils : chacun lit et modifie le sien ; le rôle n'est pas modifiable.
create policy "profil : lecture" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profil : modification" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (display_name, locale, country, keep_history) on public.profiles to authenticated;

-- Organisations
create policy "org : lecture membres" on public.organizations for select to authenticated
  using (public.is_org_member(id) or public.is_admin());
create policy "org : modification admins" on public.organizations for update to authenticated
  using (public.is_org_admin(id)) with check (public.is_org_admin(id));

create policy "membres : lecture" on public.organization_members for select to authenticated
  using (public.is_org_member(org_id) or public.is_admin());
create policy "membres : retrait par admin ou départ" on public.organization_members for delete to authenticated
  using ((public.is_org_admin(org_id) and role <> 'owner') or (user_id = auth.uid() and role <> 'owner'));

create policy "invitations : lecture admins" on public.organization_invitations for select to authenticated
  using (public.is_org_admin(org_id));
create policy "invitations : annulation admins" on public.organization_invitations for delete to authenticated
  using (public.is_org_admin(org_id));

-- Consentements : chacun gère les siens.
create policy "consentements : lecture" on public.consents for select to authenticated
  using (user_id = auth.uid());
create policy "consentements : ajout" on public.consents for insert to authenticated
  with check (user_id = auth.uid() and withdrawn_at is null);
create policy "consentements : retrait" on public.consents for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.consents from authenticated, anon;
grant update (withdrawn_at) on public.consents to authenticated;

-- Référentiel public en lecture.
create policy "catégories : lecture publique" on public.scam_categories for select to anon, authenticated using (active or public.is_admin());
create policy "catégories : gestion admin" on public.scam_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "domaines officiels : lecture publique" on public.official_domains for select to anon, authenticated using (true);
create policy "domaines officiels : gestion admin" on public.official_domains for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "offres : lecture publique" on public.plans for select to anon, authenticated using (active or public.is_admin());
create policy "offres : gestion admin" on public.plans for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- known_indicators et url_check_cache : aucune politique = serveur uniquement.

-- Analyses : lecture par l'auteur ou l'organisation ; suppression par
-- l'auteur ou un admin d'organisation. Les écritures passent par le serveur.
create policy "analyses : lecture" on public.analyses for select to authenticated
  using (user_id = auth.uid() or (org_id is not null and public.is_org_member(org_id)) or public.is_admin());
create policy "analyses : suppression" on public.analyses for delete to authenticated
  using (user_id = auth.uid() or (org_id is not null and public.is_org_admin(org_id)));

create policy "entrées : lecture" on public.analysis_inputs for select to authenticated using (public.can_read_analysis(analysis_id));
create policy "signaux : lecture" on public.analysis_signals for select to authenticated using (public.can_read_analysis(analysis_id));
create policy "vérifications : lecture" on public.analysis_checks for select to authenticated using (public.can_read_analysis(analysis_id));
create policy "conversation : lecture" on public.chat_messages for select to authenticated using (public.can_read_analysis(analysis_id));

-- Signalements : l'auteur voit et retire les siens, les modérateurs voient tout,
-- tout le monde voit les signalements validés.
create policy "signalements : lecture" on public.community_reports for select to anon, authenticated
  using (status = 'approved' or author_id = auth.uid() or public.is_moderator());
create policy "signalements : dépôt" on public.community_reports for insert to authenticated
  with check (author_id = auth.uid() and status = 'pending');
create policy "signalements : retrait par l'auteur" on public.community_reports for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid() and status = 'withdrawn');
create policy "signalements : modération" on public.community_reports for update to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

create policy "modération : lecture" on public.moderation_events for select to authenticated using (public.is_moderator());
create policy "modération : ajout" on public.moderation_events for insert to authenticated
  with check (public.is_moderator() and moderator_id = auth.uid());

-- Abonnements et quotas : lecture seule pour le propriétaire.
create policy "abonnements : lecture" on public.subscriptions for select to authenticated
  using (user_id = auth.uid() or (org_id is not null and public.is_org_admin(org_id)) or public.is_admin());
create policy "quotas : lecture" on public.usage_counters for select to authenticated
  using (user_id = auth.uid());

-- Clés API : visibles (préfixe et nom) par les admins de l'organisation.
create policy "clés API : lecture" on public.api_keys for select to authenticated using (public.is_org_admin(org_id));
create policy "clés API : révocation" on public.api_keys for update to authenticated
  using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));
revoke update on public.api_keys from authenticated, anon;
grant update (revoked_at, name) on public.api_keys to authenticated;

-- Journal : lecture par les admins Verifia uniquement.
create policy "journal : lecture admin" on public.audit_logs for select to authenticated using (public.is_admin());

-- Les fonctions d'aide ne sont pas appelables par les visiteurs anonymes.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
