-- Effets des objets (texte du jeu, source communautaire) et emblèmes qui ne se fabriquent pas.
alter table public.items add column if not exists description jsonb;
alter table public.items add column if not exists description_status text not null default 'unknown';
alter table public.items add column if not exists elusive boolean not null default false;
