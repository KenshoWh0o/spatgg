-- Joueurs, parties et rangs.
--
-- Les tables vivent dans le schéma « tracker », que l'API de Supabase n'expose pas : personne ne peut les lire
-- directement, même avec la clé publiable. Le site passe par des fonctions de lecture (search_players,
-- player_profile, match_lobby, top_players, coverage), qui ne rendent jamais l'identifiant de compte (PUUID).
-- L'écriture (save_matches, save_player…) est réservée à la clé secrète.

create schema if not exists tracker;
revoke all on schema tracker from public;
grant usage on schema tracker to anon, service_role;

-- Riot ignore la casse et les espaces d'un Riot ID. On retire aussi les caractères invisibles que le client de jeu
-- glisse autour du nom quand on le copie.
create function tracker.key_of(label text) returns text
language sql immutable strict parallel safe set search_path = ''
as $$
  select lower(
    regexp_replace(normalize(label, NFKC), '[\s\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]', '', 'g')
    collate "pg_c_utf8"
  )
$$;
-- Pour les suggestions seulement : la même clé, sans accents (« elodie » propose « Élodie »).
create function tracker.fold(label text) returns text
language sql immutable strict parallel safe set search_path = ''
as $$ select regexp_replace(normalize(tracker.key_of(label), NFKD), '[\u0300-\u036f]', '', 'g') $$;

create table tracker.players (
  id integer generated always as identity primary key,
  puuid text not null unique,
  platform text not null,                   -- EUW1, EUN1…
  name text,                                -- Riot ID actuel ; null si un autre compte l'a repris depuis
  tag text,
  named_at timestamptz not null,            -- date à laquelle ce nom a été lu
  refreshed_at timestamptz,                 -- dernière mise à jour demandée à Riot
  name_key text collate "C" generated always as (tracker.key_of(name)) stored,
  tag_key text collate "C" generated always as (tracker.key_of(tag)) stored,
  search_key text collate "C" generated always as (tracker.fold(name)) stored,
  unique (name_key, tag_key)
);
create index players_search on tracker.players (search_key);

-- Une ligne par changement de rang : c'est la courbe de LP.
create table tracker.ranks (
  player_id integer not null references tracker.players on delete cascade,
  at timestamptz not null,
  tier text not null,
  division text,
  lp integer not null,
  wins integer not null,
  losses integer not null,
  primary key (player_id, at)
);

create table tracker.matches (
  id text primary key,                      -- identifiant Riot, « EUW1_8078940436 »
  played_at timestamptz not null,           -- fin de la partie
  seconds integer not null,
  set_number smallint not null,
  queue integer not null,
  boards jsonb not null                     -- les 8 plateaux, du 1er au 8e : packages/players/src/format.ts
);

create table tracker.match_players (
  match_id text not null references tracker.matches on delete cascade,
  place smallint not null check (place between 1 and 8),
  player_id integer not null references tracker.players on delete cascade,
  played_at timestamptz not null,
  primary key (match_id, place)
);
create unique index match_players_history on tracker.match_players (player_id, played_at desc, match_id) include (place);

-- Parties lues mais pas gardées (autre mode que le classé solo) : on ne les redemande pas à Riot.
create table tracker.ignored_matches (id text primary key);

-- Appels faits à Riot, pour rester sous les limites de la clé.
create table tracker.riot_calls (
  id bigint generated always as identity primary key,
  at timestamptz not null
);
create index riot_calls_at on tracker.riot_calls (at);

alter table tracker.players enable row level security;
alter table tracker.ranks enable row level security;
alter table tracker.matches enable row level security;
alter table tracker.match_players enable row level security;
alter table tracker.ignored_matches enable row level security;
alter table tracker.riot_calls enable row level security;
revoke all on all tables in schema tracker from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema tracker to service_role;

-- ---------------------------------------------------------------------------------------------------------------
-- Écriture (clé secrète)
-- ---------------------------------------------------------------------------------------------------------------

-- Retient les noms lus : [{puuid, name, tag, platform, at}]. Un nom appartient à celui qui l'a porté en dernier.
create function tracker.remember(seen jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  -- Une écriture à la fois : deux mises à jour simultanées ne se disputent pas un nom.
  perform pg_catalog.pg_advisory_xact_lock(190012);
  update tracker.players p set name = null, tag = null
  from jsonb_to_recordset(seen) s(puuid text, name text, tag text, at bigint)
  where p.name_key = tracker.key_of(s.name) and p.tag_key = tracker.key_of(s.tag)
    and p.puuid <> s.puuid and p.named_at < to_timestamp(s.at / 1000.0);

  insert into tracker.players as p (puuid, platform, name, tag, named_at)
  select n.puuid, n.platform, case when n.owner then n.name end, case when n.owner then n.tag end, n.at
  from (
    select l.*,
      row_number() over (partition by tracker.key_of(l.name), tracker.key_of(l.tag) order by l.at desc, l.puuid) = 1
      and not exists (
        select 1 from tracker.players o
        where o.name_key = tracker.key_of(l.name) and o.tag_key = tracker.key_of(l.tag) and o.puuid <> l.puuid
      ) as owner
    from (
      select distinct on (s.puuid) s.puuid, s.platform, nullif(s.name, '') as name, nullif(s.tag, '') as tag,
        to_timestamp(s.at / 1000.0) as at
      from jsonb_to_recordset(seen) s(puuid text, platform text, name text, tag text, at bigint)
      order by s.puuid, s.at desc
    ) l
  ) n
  on conflict (puuid) do update set name = excluded.name, tag = excluded.tag, named_at = excluded.named_at
  where excluded.named_at > p.named_at;
end
$$;

-- Range des parties (au plus une centaine par appel) et rend le nombre de nouvelles.
create function public.save_matches(payload jsonb) returns integer
language plpgsql set search_path = ''
as $$
declare
  saved integer;
  link record;
  twin tracker.players;
begin
  perform tracker.remember((
    select jsonb_agg(jsonb_build_object(
      'puuid', b.board->>'puuid', 'name', b.board->>'name', 'tag', b.board->>'tag', 'at', g.game->'at',
      'platform', split_part(g.game->>'id', '_', 1)
    ))
    from jsonb_array_elements(payload) g(game), jsonb_array_elements(g.game->'players') b(board)
  ));

  insert into tracker.matches (id, played_at, seconds, set_number, queue, boards)
  select g.game->>'id', to_timestamp((g.game->>'at')::bigint / 1000.0), (g.game->>'seconds')::integer,
    (g.game->>'set')::smallint, (g.game->>'queue')::integer,
    (select jsonb_agg(b.board - array['puuid', 'name', 'tag'] order by b.place)
     from jsonb_array_elements(g.game->'players') with ordinality b(board, place))
  from jsonb_array_elements(payload) g(game)
  on conflict (id) do nothing;
  get diagnostics saved = row_count;

  insert into tracker.match_players (match_id, place, player_id, played_at)
  select g.game->>'id', b.place, p.id, to_timestamp((g.game->>'at')::bigint / 1000.0)
  from jsonb_array_elements(payload) g(game)
  cross join jsonb_array_elements(g.game->'players') with ordinality b(board, place)
  join tracker.players p on p.puuid = b.board->>'puuid'
  on conflict (match_id, place) do nothing;

  -- Riot donne d'autres PUUID à une autre application. Une partie déjà rangée dit alors qui est qui : même partie,
  -- même place, même personne. L'ancienne fiche reprend le nouvel identifiant, et le nom s'il est plus récent.
  for link in
    select distinct mp.player_id as former, p.puuid as account
    from jsonb_array_elements(payload) g(game)
    cross join jsonb_array_elements(g.game->'players') with ordinality b(board, place)
    join tracker.players p on p.puuid = b.board->>'puuid'
    join tracker.match_players mp on mp.match_id = g.game->>'id' and mp.place = b.place
    where mp.player_id <> p.id
  loop
    select * into twin from tracker.players p where p.puuid = link.account;
    continue when twin.id = link.former;
    update tracker.match_players mp set player_id = link.former where mp.player_id = twin.id;
    insert into tracker.ranks (player_id, at, tier, division, lp, wins, losses)
    select link.former, r.at, r.tier, r.division, r.lp, r.wins, r.losses from tracker.ranks r where r.player_id = twin.id
    on conflict do nothing;
    delete from tracker.players p where p.id = twin.id;
    update tracker.players p set puuid = twin.puuid, refreshed_at = coalesce(twin.refreshed_at, p.refreshed_at)
    where p.id = link.former;
    update tracker.players p set name = twin.name, tag = twin.tag, named_at = twin.named_at
    where p.id = link.former and twin.named_at > p.named_at;
  end loop;
  return saved;
end
$$;

-- Compte et rang lus chez Riot : {puuid, name, tag, platform, at, rank: {tier, division, lp, wins, losses} | null}.
create function public.save_player(payload jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  player integer;
  moment timestamptz := to_timestamp((payload->>'at')::bigint / 1000.0);
begin
  perform tracker.remember(jsonb_build_array(payload));
  update tracker.players p set refreshed_at = moment where p.puuid = payload->>'puuid' returning p.id into player;
  if jsonb_typeof(payload->'rank') = 'object' then
    insert into tracker.ranks (player_id, at, tier, division, lp, wins, losses)
    select player, moment, r.tier, r.division, r.lp, r.wins, r.losses
    from jsonb_to_record(payload->'rank') r(tier text, division text, lp integer, wins integer, losses integer)
    where (r.tier, coalesce(r.division, ''), r.lp, r.wins, r.losses) is distinct from (
      select (l.tier, coalesce(l.division, ''), l.lp, l.wins, l.losses)
      from tracker.ranks l where l.player_id = player order by l.at desc limit 1
    )
    on conflict do nothing;
  end if;
end
$$;

-- Parties à demander à Riot pour ce compte : celles qu'on n'a pas, ou qu'on a rangées sans lui.
create function public.missing_matches(account text, match_ids text[]) returns text[]
language sql stable set search_path = ''
as $$
  select coalesce(array_agg(i.id order by i.rank), '{}')
  from unnest(match_ids) with ordinality i(id, rank)
  where not exists (
    select 1 from tracker.match_players mp join tracker.players p on p.id = mp.player_id
    where mp.match_id = i.id and p.puuid = account
  ) and not exists (select 1 from tracker.ignored_matches o where o.id = i.id)
$$;
create function public.ignore_matches(match_ids text[]) returns void
language sql set search_path = ''
as $$ insert into tracker.ignored_matches select unnest(match_ids) on conflict do nothing $$;

-- Réserve des appels à Riot : 0 si accordés, sinon les millisecondes à attendre (rien n'est réservé).
create function public.take_riot_calls(calls integer, per_second integer, per_two_minutes integer) returns integer
language plpgsql set search_path = ''
as $$
declare
  moment timestamptz;
  span record;
  freed timestamptz;
  pause integer := 0;
begin
  perform pg_catalog.pg_advisory_xact_lock(190011);
  moment := clock_timestamp();
  delete from tracker.riot_calls c where c.at < moment - interval '2 minutes';
  for span in
    select * from (values (interval '1 second', per_second), (interval '2 minutes', per_two_minutes)) v(width, cap)
  loop
    -- L'appel qui doit sortir de la fenêtre pour que la demande passe.
    select c.at into freed from tracker.riot_calls c
    where c.at > moment - span.width order by c.at desc offset greatest(span.cap - calls, 0) limit 1;
    if found then
      pause := greatest(pause, ceil(extract(epoch from freed + span.width - moment) * 1000)::integer);
    end if;
  end loop;
  if pause = 0 then
    insert into tracker.riot_calls (at) select moment from generate_series(1, calls);
  end if;
  return pause;
end
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Lecture (clé publiable, appelée par le serveur du site)
-- ---------------------------------------------------------------------------------------------------------------

create function tracker.millis(moment timestamptz) returns bigint
language sql immutable strict parallel safe set search_path = ''
as $$ select round(extract(epoch from moment) * 1000)::bigint $$;

-- Suggestions pour « nom » ou « nom#tag » : [{name, tag, platform, games, last, places}].
create function tracker.search_players(query text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with asked as (
    select tracker.fold(split_part(left(query, 64), '#', 1)) as name, tracker.fold(split_part(left(query, 64), '#', 2)) as tag
  ), found as (
    select p.id, p.name, p.tag, p.platform, p.search_key = a.name as exact
    from asked a join tracker.players p on p.search_key >= a.name and p.search_key < a.name || chr(1114111)
    where length(a.name) >= 2 and starts_with(tracker.fold(p.tag), a.tag)
    order by length(p.search_key), p.search_key
    limit 300
  ), counted as (
    select f.*, (select count(*) from tracker.match_players mp where mp.player_id = f.id) as games from found f
  ), best as (
    select * from counted order by exact desc, games desc, name limit 8
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', b.name, 'tag', b.tag, 'platform', b.platform, 'games', b.games,
    'last', (select tracker.millis(max(mp.played_at)) from tracker.match_players mp where mp.player_id = b.id),
    'places', (select coalesce(jsonb_agg(l.place order by l.played_at desc), '[]') from (
      select mp.place, mp.played_at from tracker.match_players mp where mp.player_id = b.id order by mp.played_at desc limit 5
    ) l)
  ) order by b.exact desc, b.games desc, b.name), '[]')
  from best b
$$;

-- Fiche d'un joueur : identité, courbe de rang, nombre de parties connues, et une page de parties avec son plateau.
create function tracker.player_profile(riot_name text, riot_tag text, take integer, before bigint) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'player', jsonb_build_object(
      'name', p.name, 'tag', p.tag, 'platform', p.platform, 'refreshedAt', tracker.millis(p.refreshed_at)
    ),
    'total', (select count(*) from tracker.match_players mp where mp.player_id = p.id),
    'ranks', (select coalesce(jsonb_agg(jsonb_build_object(
      'at', tracker.millis(r.at), 'tier', r.tier, 'division', r.division, 'lp', r.lp, 'wins', r.wins, 'losses', r.losses
    ) order by r.at), '[]') from tracker.ranks r where r.player_id = p.id),
    'matches', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', h.match_id, 'at', tracker.millis(h.played_at), 'seconds', m.seconds, 'set', m.set_number, 'place', h.place,
      'board', m.boards->(h.place - 1)
    ) order by h.played_at desc, h.match_id desc), '[]')
    from (
      select mp.match_id, mp.place, mp.played_at from tracker.match_players mp
      where mp.player_id = p.id and (before is null or mp.played_at < to_timestamp(before / 1000.0))
      order by mp.played_at desc, mp.match_id desc limit least(greatest(take, 1), 100)
    ) h join tracker.matches m on m.id = h.match_id)
  )
  from tracker.players p
  where p.name_key = tracker.key_of(riot_name) and p.tag_key = tracker.key_of(riot_tag)
$$;

-- Les huit plateaux d'une partie, du 1er au 8e, avec le nom actuel de chaque joueur.
create function tracker.match_lobby(match_id text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', m.id, 'at', tracker.millis(m.played_at), 'seconds', m.seconds, 'set', m.set_number,
    'boards', (select jsonb_agg(
      b.board || jsonb_build_object('place', b.place, 'name', p.name, 'tag', p.tag, 'platform', p.platform) order by b.place
    )
    from jsonb_array_elements(m.boards) with ordinality b(board, place)
    left join tracker.match_players mp on mp.match_id = m.id and mp.place = b.place
    left join tracker.players p on p.id = mp.player_id)
  )
  from tracker.matches m where m.id = $1
$$;

-- Les meilleures moyennes de l'échantillon, à partir d'un nombre de parties.
create function tracker.top_players(min_games integer, take integer) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with best as (
    select mp.player_id, count(*) as games, avg(mp.place) as avg,
      count(*) filter (where mp.place <= 4) as top4, count(*) filter (where mp.place = 1) as wins
    from tracker.match_players mp join tracker.players p on p.id = mp.player_id and p.name is not null
    group by mp.player_id having count(*) >= greatest(min_games, 3)
    order by avg(mp.place), count(*) desc, mp.player_id limit least(greatest(take, 1), 50)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'name', p.name, 'tag', p.tag, 'platform', p.platform, 'games', b.games, 'avg', round(b.avg, 2),
    'top4', b.top4, 'wins', b.wins
  ) order by b.avg, b.games desc, b.player_id), '[]')
  from best b join tracker.players p on p.id = b.player_id
$$;

-- Ce qu'on connaît : nombre de joueurs et de parties, première et dernière date.
create function tracker.coverage() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'players', (select count(*) from tracker.players p where p.name is not null), 'matches', count(*),
    'from', tracker.millis(min(m.played_at)), 'to', tracker.millis(max(m.played_at))
  ) from tracker.matches m
$$;

create function public.search_players(q text) returns jsonb
language sql stable set search_path = '' as $$ select tracker.search_players(q) $$;
create function public.player_profile(riot_name text, riot_tag text, take integer default 20, before bigint default null)
returns jsonb language sql stable set search_path = ''
as $$ select tracker.player_profile(riot_name, riot_tag, take, before) $$;
create function public.match_lobby(match_id text) returns jsonb
language sql stable set search_path = '' as $$ select tracker.match_lobby(match_id) $$;
create function public.top_players(min_games integer default 10, take integer default 20) returns jsonb
language sql stable set search_path = '' as $$ select tracker.top_players(min_games, take) $$;
create function public.coverage() returns jsonb
language sql stable set search_path = '' as $$ select tracker.coverage() $$;

-- Droits : lecture pour le site (clé publiable), écriture pour la clé secrète, rien pour les autres.
revoke execute on all functions in schema tracker from public;
grant execute on all functions in schema tracker to service_role;
grant execute on function
  tracker.search_players(text), tracker.player_profile(text, text, integer, bigint), tracker.match_lobby(text),
  tracker.top_players(integer, integer), tracker.coverage() to anon;
revoke execute on function
  public.save_matches(jsonb), public.save_player(jsonb), public.missing_matches(text, text[]), public.ignore_matches(text[]),
  public.take_riot_calls(integer, integer, integer) from public, anon, authenticated;
grant execute on function
  public.save_matches(jsonb), public.save_player(jsonb), public.missing_matches(text, text[]), public.ignore_matches(text[]),
  public.take_riot_calls(integer, integer, integer) to service_role;
revoke execute on function
  public.search_players(text), public.player_profile(text, text, integer, bigint), public.match_lobby(text),
  public.top_players(integer, integer), public.coverage() from public, authenticated;
grant execute on function
  public.search_players(text), public.player_profile(text, text, integer, bigint), public.match_lobby(text),
  public.top_players(integer, integer), public.coverage() to anon, service_role;
