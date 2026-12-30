import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { MatchPayload } from '../src/index.ts';

const MIGRATION = new URL('../../../supabase/migrations/20261230000000_players.sql', import.meta.url);

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  // Rôles qui existent d'office chez Supabase, avec leurs droits par défaut sur le schéma public.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `);
  await db.exec(fs.readFileSync(MIGRATION, 'utf8'));
});
beforeEach(() => db.exec('truncate tracker.players, tracker.matches, tracker.ignored_matches, tracker.riot_calls restart identity cascade'));

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 17, 20);
/** Une partie à huit joueurs ; `who` remplace les premiers, le 1er de la liste finit 1er. */
function game(id: string, at: number, who: [puuid: string, name: string, tag: string][] = []): MatchPayload {
  const players = Array.from({ length: 8 }, (_, i) => {
    const [puuid, name, tag] = who[i] ?? [`${id}-p${i}`, `Bot ${id} ${i}`, 'BOT'];
    return {
      puuid, name, tag, level: 9 - Math.floor(i / 3), round: 34 - i, gold: i, seconds: 2000 - 60 * i,
      units: [['Jax', 3, 'Blade', 'Gun'], ['Vi', 1]] as [string, number, ...string[]][],
      traits: [['Slayer', 2, 1]] as [string, number, number][],
    };
  });
  return { id: `EUW1_${id}`, at, seconds: 2083, set: 19, queue: 1100, players };
}
const as = async <T>(role: string, sql: string, params: unknown[] = []): Promise<T[]> => {
  await db.exec(`set role ${role}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
};
const save = async (...games: MatchPayload[]) =>
  (await as<{ n: number }>('service_role', 'select public.save_matches($1::jsonb) n', [JSON.stringify(games)]))[0].n;
const search = async (q: string) =>
  (await as<{ r: { name: string; tag: string; games: number; places: number[] }[] }>('anon', 'select public.search_players($1) r', [q]))[0].r;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const profile = async (name: string, tag: string, ...more: unknown[]): Promise<any> =>
  (await as<{ r: unknown }>('anon', `select public.player_profile($1, $2${more.map((_, i) => `, $${i + 3}`).join('')}) r`, [name, tag, ...more]))[0].r;

describe('save_matches', () => {
  it('range une partie et ses huit joueurs, une seule fois', async () => {
    expect(await save(game('1', T0), game('2', T0 + DAY))).toBe(2);
    expect(await save(game('1', T0), game('3', T0))).toBe(1);
    const { rows } = await db.query(
      'select (select count(*)::int from tracker.matches) m, (select count(*)::int from tracker.match_players) mp, (select count(*)::int from tracker.players) p',
    );
    expect(rows[0]).toEqual({ m: 3, mp: 24, p: 24 });
  });
  it('garde le nom le plus récent, même si une vieille partie arrive après', async () => {
    await save(game('1', T0, [['A', 'Ancien Nom', 'EUW']]));
    await save(game('2', T0 + DAY, [['A', 'Nouveau', '1234']]));
    await save(game('0', T0 - DAY, [['A', 'Encore Avant', 'EUW']]));
    expect(await search('ancien')).toEqual([]);
    expect(await search('encore')).toEqual([]);
    expect(await search('nouveau')).toMatchObject([{ name: 'Nouveau', tag: '1234', games: 3 }]);
  });
  it('retire son nom à l’ancien porteur quand un autre compte l’a repris', async () => {
    await save(game('1', T0, [['A', 'Convoité', 'EUW']]));
    await save(game('2', T0 + DAY, [['B', 'convoite', 'EUW'], ['C', 'CONVOITÉ', 'euw']]));
    expect((await profile('Convoité', 'EUW')).matches.map((m: { id: string }) => m.id)).toEqual(['EUW1_2']);
    // Et dans l'autre sens : une vieille partie ne reprend pas le nom à son porteur actuel.
    await save(game('3', T0 - DAY, [['D', 'Convoité', 'EUW']]));
    expect((await profile('Convoité', 'EUW')).matches).toHaveLength(1);
    const lobby = (await as<{ r: { boards: { name: string | null }[] } }>('anon', `select public.match_lobby('EUW1_1') r`))[0].r;
    expect(lobby.boards[0].name).toBeNull();
  });
  it('accepte deux comptes qui échangent leurs noms dans le même envoi', async () => {
    await save(game('1', T0, [['A', 'Un', 'EUW'], ['B', 'Deux', 'EUW']]));
    await save(game('2', T0 + DAY, [['B', 'Un', 'EUW'], ['A', 'Deux', 'EUW']]));
    expect((await profile('un', 'euw')).matches.map((m: { place: number }) => m.place)).toEqual([1, 2]);
    expect((await profile('deux', 'euw')).matches.map((m: { place: number }) => m.place)).toEqual([2, 1]);
  });
});

describe('search_players', () => {
  beforeEach(async () => {
    await save(
      game('1', T0, [['A', 'Élodie du 13', 'EUW'], ['B', 'Elodium', 'FR1'], ['C', '한국어 이름', 'KR1']]),
      game('2', T0 + DAY, [['B', 'Elodium', 'FR1']]),
      game('3', T0 + 2 * DAY, [['X', 'Autre', 'EUW'], ['B', 'Elodium', 'FR1']]),
    );
  });
  it('trouve par début de nom, sans tenir compte des accents, des espaces ni de la casse', async () => {
    expect((await search('ELODIE D')).map((p) => p.name)).toEqual(['Élodie du 13']);
    expect((await search('elodi')).map((p) => p.name)).toEqual(['Elodium', 'Élodie du 13']);
    expect((await search('한국')).map((p) => p.name)).toEqual(['한국어 이름']);
  });
  it('donne les parties connues et les cinq dernières places, la plus récente d’abord', async () => {
    expect((await search('elodium'))[0]).toMatchObject({ tag: 'FR1', games: 3, places: [2, 1, 2] });
  });
  it('comprend « nom#tag », même avec les caractères invisibles que le client de jeu ajoute au copier-coller', async () => {
    expect((await search('elodi#fr')).map((p) => p.name)).toEqual(['Elodium']);
    expect((await search('\u2066Elodium\u2069 \u2066#FR1\u2069')).map((p) => p.name)).toEqual(['Elodium']);
  });
  it('ne prend pas % et _ pour des jokers, et ne répond rien à une saisie trop courte', async () => {
    expect(await search('%lod')).toEqual([]);
    expect(await search('____')).toEqual([]);
    expect(await search('e')).toEqual([]);
    expect(await search('')).toEqual([]);
  });
});

describe('player_profile et match_lobby', () => {
  it('rend les parties du joueur, la plus récente d’abord, avec son plateau et rien qui identifie le compte', async () => {
    await save(game('1', T0, [['A', 'Moi', 'EUW']]), game('2', T0 + DAY, [['B', 'Rival', 'EUW'], ['A', 'Moi', 'EUW']]));
    const p = await profile('moi', 'euw');
    expect(p.player).toMatchObject({ name: 'Moi', tag: 'EUW', platform: 'EUW1', refreshedAt: null });
    expect(p.total).toBe(2);
    expect(p.matches).toHaveLength(2);
    expect(p.matches[0]).toEqual({
      id: 'EUW1_2', at: T0 + DAY, seconds: 2083, set: 19, place: 2,
      board: { level: 9, round: 33, gold: 1, seconds: 1940, units: [['Jax', 3, 'Blade', 'Gun'], ['Vi', 1]], traits: [['Slayer', 2, 1]] },
    });
    expect(JSON.stringify(p)).not.toMatch(/puuid/i);
  });
  it('se lit par pages, et répond null pour un joueur inconnu', async () => {
    await save(...[0, 1, 2, 3].map((i) => game(String(i), T0 + i * DAY, [['A', 'Moi', 'EUW']])));
    expect((await profile('Moi', 'EUW', 2)).matches.map((m: { id: string }) => m.id)).toEqual(['EUW1_3', 'EUW1_2']);
    expect((await profile('Moi', 'EUW', 2, T0 + 2 * DAY)).matches.map((m: { id: string }) => m.id)).toEqual(['EUW1_1', 'EUW1_0']);
    expect(await profile('Personne', 'EUW')).toBeNull();
  });
  it('rend les huit plateaux d’une partie, du 1er au 8e, avec le nom actuel des joueurs', async () => {
    await save(game('1', T0, [['A', 'Vieux', 'EUW']]));
    await save(game('2', T0 + DAY, [['A', 'Neuf', 'EUW']]));
    const [{ r }] = await as<{ r: { id: string; at: number; boards: { place: number; name: string; tag: string; units: unknown[] }[] } }>(
      'anon', `select public.match_lobby('EUW1_1') r`,
    );
    expect(r).toMatchObject({ id: 'EUW1_1', at: T0, seconds: 2083, set: 19 });
    expect(r.boards.map((b) => b.place)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(r.boards[0]).toMatchObject({ name: 'Neuf', tag: 'EUW', level: 9 });
    expect(JSON.stringify(r)).not.toMatch(/puuid/i);
    expect((await as<{ r: unknown }>('anon', `select public.match_lobby('EUW1_404') r`))[0].r).toBeNull();
  });
});

describe('rangs', () => {
  it('garde un point par changement de rang, du plus ancien au plus récent', async () => {
    await save(game('1', T0, [['A', 'Moi', 'EUW']]));
    const put = (at: number, rank: unknown) =>
      as('service_role', 'select public.save_player($1::jsonb)', [JSON.stringify({ puuid: 'A', name: 'Moi', tag: 'EUW', platform: 'EUW1', at, rank })]);
    await put(T0, { tier: 'DIAMOND', division: 'II', lp: 40, wins: 20, losses: 30 });
    await put(T0 + 1000, { tier: 'DIAMOND', division: 'II', lp: 40, wins: 20, losses: 30 });
    await put(T0 + DAY, { tier: 'DIAMOND', division: 'I', lp: 5, wins: 24, losses: 31 });
    const p = await profile('Moi', 'EUW');
    expect(p.player.refreshedAt).toBe(T0 + DAY);
    expect(p.ranks).toEqual([
      { at: T0, tier: 'DIAMOND', division: 'II', lp: 40, wins: 20, losses: 30 },
      { at: T0 + DAY, tier: 'DIAMOND', division: 'I', lp: 5, wins: 24, losses: 31 },
    ]);
  });
  it('réunit un joueur et ses parties quand l’application Riot change (autres PUUID, mêmes personnes)', async () => {
    await save(game('1', T0, [['A', 'Moi', 'EUW'], ['B', 'Rival', 'EUW']]), game('2', T0 + DAY, [['A', 'Moi', 'EUW']]));
    await as('service_role', 'select public.save_player($1::jsonb)', [
      JSON.stringify({ puuid: 'A2', name: 'Moi', tag: 'EUW', platform: 'EUW1', at: T0 + 2 * DAY, rank: null }),
    ]);
    const missing = (ids: string[]) =>
      as<{ r: string[] }>('service_role', 'select public.missing_matches($1, $2::text[]) r', ['A2', ids]).then((rows) => rows[0].r);
    expect(await missing(['EUW1_2', 'EUW1_1'])).toEqual(['EUW1_2', 'EUW1_1']);
    // Riot relit la partie 1 avec les nouveaux identifiants : même partie, même place, même personne.
    const again = game('1', T0, [['A2', 'Moi', 'EUW'], ['B2', 'Rival', 'EUW']]);
    again.players.slice(2).forEach((p) => (p.puuid += '-bis'));
    expect(await save(again)).toBe(0);
    expect((await profile('Moi', 'EUW')).matches.map((m: { id: string }) => m.id)).toEqual(['EUW1_2', 'EUW1_1']);
    expect((await profile('Rival', 'EUW')).total).toBe(1);
    expect(await missing(['EUW1_2', 'EUW1_1'])).toEqual([]);
    const { rows } = await db.query<{ n: number }>(`select count(*)::int n from tracker.players`);
    expect(rows[0].n).toBe(2 + 6 + 7);
  });
});

describe('missing_matches', () => {
  it('dit quelles parties manquent encore, dans l’ordre demandé', async () => {
    await save(game('1', T0, [['A', 'Moi', 'EUW']]));
    const rows = await as<{ r: string[] }>('service_role', `select public.missing_matches('A', $1::text[]) r`, [['EUW1_3', 'EUW1_1', 'EUW1_2']]);
    expect(rows[0].r).toEqual(['EUW1_3', 'EUW1_2']);
  });
  it('ne redemande pas une partie lue puis écartée (autre mode de jeu)', async () => {
    await as('service_role', 'select public.ignore_matches($1::text[])', [['EUW1_7', 'EUW1_7', 'EUW1_8']]);
    const rows = await as<{ r: string[] }>('service_role', `select public.missing_matches('A', $1::text[]) r`, [['EUW1_7', 'EUW1_9']]);
    expect(rows[0].r).toEqual(['EUW1_9']);
  });
});

describe('top_players', () => {
  it('classe les joueurs les plus réguliers de l’échantillon', async () => {
    await save(
      ...[0, 1, 2].map((i) => game(String(i), T0 + i * DAY, [['A', 'Fort', 'EUW'], ['B', 'Moyen', 'EUW']])),
      game('9', T0, [['C', 'Une Fois', 'EUW']]),
    );
    const [{ r }] = await as<{ r: { name: string; games: number; avg: number }[] }>('anon', 'select public.top_players(3, 10) r');
    expect(r).toMatchObject([{ name: 'Fort', games: 3, avg: 1 }, { name: 'Moyen', games: 3, avg: 2 }]);
  });
});

describe('coverage', () => {
  it('dit combien de joueurs et de parties on connaît, et de quand à quand', async () => {
    expect((await as<{ r: unknown }>('anon', 'select public.coverage() r'))[0].r).toEqual({ players: 0, matches: 0, from: null, to: null });
    await save(game('1', T0), game('2', T0 + DAY));
    expect((await as<{ r: unknown }>('anon', 'select public.coverage() r'))[0].r).toEqual({ players: 16, matches: 2, from: T0, to: T0 + DAY });
  });
});

describe('take_riot_calls', () => {
  it('accorde les appels jusqu’à la limite, puis dit combien de temps attendre', async () => {
    const take = async (n: number) =>
      (await as<{ r: number }>('service_role', 'select public.take_riot_calls($1, 5, 8) r', [n]))[0].r;
    expect(await take(4)).toBe(0);
    // 4 + 2 dépasse la limite d'une seconde (5).
    const wait = await take(2);
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(1000);
    await db.exec(`update tracker.riot_calls set at = at - interval '2 seconds'`);
    expect(await take(4)).toBe(0);
    await db.exec(`update tracker.riot_calls set at = at - interval '2 seconds'`);
    // 8 appels en deux minutes : la limite longue est atteinte.
    expect(await take(1)).toBeGreaterThan(60_000);
  });
});

describe('droits', () => {
  it('un visiteur ne lit aucune table et n’appelle aucune fonction d’écriture', async () => {
    await save(game('1', T0));
    for (const table of ['players', 'matches', 'match_players', 'ranks', 'ignored_matches', 'riot_calls']) {
      await expect(as('anon', `select * from tracker.${table}`)).rejects.toThrow(/permission denied/);
      await expect(as('authenticated', `select * from tracker.${table}`)).rejects.toThrow(/permission denied/);
    }
    for (const role of ['anon', 'authenticated']) {
      await expect(as(role, `select public.save_matches('[]'::jsonb)`)).rejects.toThrow(/permission denied/);
      await expect(as(role, `select public.save_player('{}'::jsonb)`)).rejects.toThrow(/permission denied/);
      await expect(as(role, `select public.take_riot_calls(1, 1, 1)`)).rejects.toThrow(/permission denied/);
      await expect(as(role, `select public.missing_matches('A', '{}')`)).rejects.toThrow(/permission denied/);
      await expect(as(role, `select public.ignore_matches('{}')`)).rejects.toThrow(/permission denied/);
    }
  });
  it('les tables ont la sécurité par ligne activée', async () => {
    const { rows } = await db.query<{ ok: boolean }>(
      `select bool_and(relrowsecurity) ok from pg_class where relnamespace = 'tracker'::regnamespace and relkind = 'r'`,
    );
    expect(rows[0].ok).toBe(true);
  });
});
