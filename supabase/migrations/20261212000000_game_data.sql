-- Données du jeu (une copie par patch), lues par le site, écrites seulement par le script d'import
-- (clé secrète, côté serveur). Les noms et textes sont en jsonb : {"fr": "...", "en": "..."}.
-- Statuts possibles : official (Riot), derived (calculé par spatgg), community (tiers), unknown.

create table if not exists public.patches (
  version text primary key,
  set_number integer not null,
  set_core_name text not null,
  set_name jsonb not null,
  ddragon_version text not null,
  released_at date,
  imported_at timestamptz not null default now(),
  is_current boolean not null default false,
  sources jsonb not null default '[]'::jsonb,
  team_planner jsonb,
  sample jsonb
);
create unique index if not exists patches_one_current on public.patches (is_current) where is_current;

create table if not exists public.champions (
  patch text not null references public.patches (version) on delete cascade,
  id text not null,
  name jsonb not null,
  cost smallint not null,
  traits text[] not null default '{}',
  traits_status text not null,
  forms text[] not null default '{}',
  icon text not null,
  splash text not null,
  art text,
  planner_code integer,
  planner_code_status text not null,
  unlockable boolean not null default false,
  primary key (patch, id)
);

create table if not exists public.traits (
  patch text not null references public.patches (version) on delete cascade,
  id text not null,
  name jsonb not null,
  icon text not null,
  is_unique boolean not null default false,
  tiers jsonb not null default '[]'::jsonb,
  tier_total smallint,
  tiers_status text not null,
  counts_stars boolean not null default false,
  variable boolean not null default false,
  note jsonb,
  primary key (patch, id)
);

create table if not exists public.items (
  patch text not null references public.patches (version) on delete cascade,
  id text not null,
  name jsonb not null,
  icon text not null,
  kind text not null check (kind in ('component', 'standard', 'emblem', 'radiant', 'artifact', 'other')),
  recipe text[],
  recipe_status text not null,
  trait text,
  primary key (patch, id)
);

create table if not exists public.augments (
  patch text not null references public.patches (version) on delete cascade,
  id text not null,
  name jsonb not null,
  description jsonb not null,
  icon text not null,
  primary key (patch, id)
);

create table if not exists public.encounters (
  patch text not null references public.patches (version) on delete cascade,
  id text not null,
  name jsonb not null,
  description jsonb,          -- effet, texte du jeu (null si non relevé)
  announcement jsonb,         -- phrase d'annonce du champion qui présente la rencontre
  host text,                  -- id du champion qui présente la rencontre (déduit)
  text_status text not null default 'unknown',
  primary key (patch, id)
);

create table if not exists public.unlocks (
  patch text not null references public.patches (version) on delete cascade,
  champion text not null,
  required_player_level smallint not null default 0,
  conditions jsonb not null default '[]'::jsonb,
  primary key (patch, champion)
);

create table if not exists public.shop_rules (
  patch text primary key references public.patches (version) on delete cascade,
  levels jsonb not null,
  odds_status text not null,
  copies_per_champion jsonb not null,
  copies_status text not null,
  xp_to_next jsonb not null,
  xp_status text not null,
  notes jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb
);

-- Lecture publique, aucune écriture depuis le navigateur (la clé secrète contourne la RLS).
do $$
declare t text;
begin
  foreach t in array array['patches', 'champions', 'traits', 'items', 'augments', 'encounters', 'unlocks', 'shop_rules']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lecture publique" on public.%I', t);
    execute format('create policy "lecture publique" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
