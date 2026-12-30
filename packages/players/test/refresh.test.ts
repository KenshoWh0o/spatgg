import { describe, expect, it } from 'vitest';
import { refreshPlayer, type Database, type RiotMatch } from '../src/index.ts';

const NOW = Date.UTC(2026, 11, 30, 12);

/** Partie brute de Riot où « compte-moi » finit à la place donnée. */
const match = (id: string, queue = 1100): RiotMatch => ({
  metadata: { match_id: id },
  info: {
    game_datetime: NOW - 3_600_000, game_length: 2000, queue_id: queue, tft_set_number: 19,
    participants: Array.from({ length: 8 }, (_, i) => ({
      puuid: i === 2 ? 'compte-moi' : `compte-${i}`, riotIdGameName: i === 2 ? 'Moi' : `Autre ${i}`, riotIdTagline: 'EUW',
      placement: i + 1, level: 8, last_round: 30, gold_left: 0, time_eliminated: 1900, units: [], traits: [],
    })),
  },
});

type Reply = { status: number; body?: unknown; retryAfter?: string };
/** Faux serveur Riot : répond comme la documentation le décrit, et note les adresses demandées. */
function riot(over: Record<string, Reply | ((url: URL) => Reply)> = {}) {
  const asked: string[] = [];
  const routes: Record<string, Reply | ((url: URL) => Reply)> = {
    '/riot/account/v1/accounts/by-riot-id/': { status: 200, body: { puuid: 'compte-moi', gameName: 'Moi', tagLine: 'EUW' } },
    '/riot/account/v1/region/by-game/tft/': { status: 200, body: { puuid: 'compte-moi', game: 'tft', region: 'euw1' } },
    '/tft/league/v1/by-puuid/': {
      status: 200,
      body: [
        { queueType: 'RANKED_TFT_DOUBLE_UP', tier: 'GOLD', rank: 'I', leaguePoints: 1, wins: 1, losses: 1 },
        { queueType: 'RANKED_TFT', tier: 'DIAMOND', rank: 'II', leaguePoints: 40, wins: 20, losses: 31 },
      ],
    },
    '/tft/match/v1/matches/by-puuid/': { status: 200, body: ['EUW1_3', 'EUW1_2', 'EUW1_1'] },
    '/tft/match/v1/matches/EUW1_': (url) => ({ status: 200, body: match(url.pathname.split('/').at(-1)!) }),
    ...over,
  };
  const fetcher = async (input: string, init?: { headers?: Record<string, string> }) => {
    const url = new URL(input);
    asked.push(`${url.host.split('.')[0]}${url.pathname}`);
    expect(init?.headers?.['X-Riot-Token']).toBe('cle-de-test');
    const key = Object.keys(routes).filter((k) => url.pathname.startsWith(k)).sort((a, b) => b.length - a.length)[0];
    const route = routes[key];
    const { status, body, retryAfter } = typeof route === 'function' ? route(url) : route;
    return new Response(JSON.stringify(body ?? {}), { status, headers: retryAfter ? { 'Retry-After': retryAfter } : {} });
  };
  return { fetcher, asked };
}
/** Base en mémoire : seulement ce que `refreshPlayer` lui demande. */
function database(over: Partial<Database> & { known?: string[] } = {}) {
  const calls: [string, unknown][] = [];
  const known = new Set(over.known);
  const db: Database = {
    takeCalls: async () => 0,
    savePlayer: async (p) => void calls.push(['player', p]),
    missing: async (_account, ids) => ids.filter((id) => !known.has(id)),
    saveMatches: async (list) => (calls.push(['matches', list.map((m) => m.id)]), list.forEach((m) => known.add(m.id)), list.length),
    ignore: async (ids) => (calls.push(['ignored', ids]), ids.forEach((id) => known.add(id))),
    ...over,
  };
  return { db, calls };
}
const run = (r: ReturnType<typeof riot>, d: ReturnType<typeof database>, more: object = {}) =>
  refreshPlayer({ name: 'moi', tag: 'euw' }, { key: 'cle-de-test', fetcher: r.fetcher, db: d.db, now: () => NOW, ...more });

describe('refreshPlayer', () => {
  it('lit le compte, la région, le rang et les parties, puis range tout', async () => {
    const r = riot(), d = database();
    expect(await run(r, d)).toEqual({ status: 'ok', name: 'Moi', tag: 'EUW', added: 3, left: 0 });
    expect(r.asked).toEqual([
      'europe/riot/account/v1/accounts/by-riot-id/moi/euw',
      'europe/riot/account/v1/region/by-game/tft/by-puuid/compte-moi',
      'euw1/tft/league/v1/by-puuid/compte-moi',
      'europe/tft/match/v1/matches/by-puuid/compte-moi/ids',
      'europe/tft/match/v1/matches/EUW1_3',
      'europe/tft/match/v1/matches/EUW1_2',
      'europe/tft/match/v1/matches/EUW1_1',
    ]);
    expect(d.calls).toEqual([
      ['player', {
        puuid: 'compte-moi', name: 'Moi', tag: 'EUW', platform: 'EUW1', at: NOW,
        rank: { tier: 'DIAMOND', division: 'II', lp: 40, wins: 20, losses: 31 },
      }],
      ['matches', ['EUW1_3', 'EUW1_2', 'EUW1_1']],
    ]);
  });
  it('ne relit que les parties qui manquent, et dit combien il en reste', async () => {
    const r = riot(), d = database({ known: ['EUW1_2'] });
    expect(await run(r, d, { batch: 1 })).toMatchObject({ status: 'ok', added: 1, left: 1 });
    expect(r.asked.filter((u) => u.includes('/EUW1_'))).toEqual(['europe/tft/match/v1/matches/EUW1_3']);
  });
  it('écarte les autres modes de jeu sans les redemander', async () => {
    const r = riot({ '/tft/match/v1/matches/EUW1_2': { status: 200, body: match('EUW1_2', 1160) } }), d = database();
    expect(await run(r, d)).toMatchObject({ status: 'ok', added: 2, left: 0 });
    expect(d.calls).toContainEqual(['ignored', ['EUW1_2']]);
  });
  it('va chercher un joueur coréen sur les serveurs d’Asie', async () => {
    const r = riot({
      '/riot/account/v1/region/by-game/tft/': { status: 200, body: { region: 'kr' } },
      '/tft/match/v1/matches/by-puuid/': { status: 200, body: [] },
    });
    expect(await run(r, database())).toMatchObject({ status: 'ok', added: 0, left: 0 });
    expect(r.asked).toContain('kr/tft/league/v1/by-puuid/compte-moi');
    expect(r.asked).toContain('asia/tft/match/v1/matches/by-puuid/compte-moi/ids');
  });
  it('accepte un joueur sans rang', async () => {
    const r = riot({ '/tft/league/v1/by-puuid/': { status: 200, body: [] } }), d = database();
    expect(await run(r, d)).toMatchObject({ status: 'ok' });
    expect((d.calls[0][1] as { rank: unknown }).rank).toBeNull();
  });
  it('encode les noms avec espaces, accents et lettres non latines', async () => {
    const r = riot(), d = database();
    await refreshPlayer({ name: 'Élo 한국/x', tag: 'E#1' }, { key: 'cle-de-test', fetcher: r.fetcher, db: d.db, now: () => NOW });
    expect(r.asked[0]).toBe('europe/riot/account/v1/accounts/by-riot-id/%C3%89lo%20%ED%95%9C%EA%B5%AD%2Fx/E%231');
  });
  it('dit pourquoi ça n’a pas marché : clé refusée, joueur inconnu, débit, panne', async () => {
    const account = '/riot/account/v1/accounts/by-riot-id/';
    expect(await run(riot({ [account]: { status: 401 } }), database())).toEqual({ status: 'key' });
    expect(await run(riot({ [account]: { status: 403 } }), database())).toEqual({ status: 'key' });
    expect(await run(riot({ [account]: { status: 404 } }), database())).toEqual({ status: 'unknown' });
    expect(await run(riot({ [account]: { status: 429, retryAfter: '7' } }), database())).toEqual({ status: 'busy', wait: 7000 });
    expect(await run(riot({ [account]: { status: 503 } }), database())).toEqual({ status: 'down' });
    expect(await run(riot(), database({ takeCalls: async () => 1500 }))).toEqual({ status: 'busy', wait: 1500 });
    expect(await refreshPlayer({ name: 'moi', tag: 'euw' }, { key: '', fetcher: riot().fetcher, db: database().db })).toEqual({ status: 'key' });
  });
  it('garde ce qui est déjà lu si le débit s’arrête en route', async () => {
    let grants = 0;
    const d = database({ takeCalls: async () => (++grants > 2 ? 900 : 0) });
    expect(await run(riot(), d, { batch: 2, lot: 1 })).toEqual({ status: 'ok', name: 'Moi', tag: 'EUW', added: 1, left: 2 });
    expect(d.calls.at(-1)).toEqual(['matches', ['EUW1_3']]);
  });
});
