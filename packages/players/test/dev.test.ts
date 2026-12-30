import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fakeMatches } from '../src/dev/fake-matches.ts';
import { startDevServer, DEV_KEY, type DevServer } from '../src/dev/server.ts';

describe('fakeMatches', () => {
  const games = fakeMatches(40);
  it('invente des parties complètes, toujours les mêmes, avec des joueurs qui reviennent', () => {
    expect(fakeMatches(40)).toEqual(games);
    for (const g of games) {
      expect(g.players).toHaveLength(8);
      expect(new Set(g.players.map((p) => p.puuid)).size).toBe(8);
      for (const p of g.players) expect(p.units.length).toBeGreaterThanOrEqual(5);
    }
    const seen = games.flatMap((g) => g.players.map((p) => `${p.name}#${p.tag}`));
    expect(seen.filter((n) => n === 'Élodie du 13#EUW').length).toBeGreaterThanOrEqual(20);
  });
});

describe('serveur local', () => {
  let server: DevServer;
  beforeAll(async () => void (server = await startDevServer({ port: 0, matches: fakeMatches(40) })));
  afterAll(() => server.close());
  const rpc = (name: string, args: Record<string, unknown>, init: RequestInit = {}) =>
    fetch(`${server.url}/rest/v1/rpc/${name}?${new URLSearchParams(args as Record<string, string>)}`, { headers: { apikey: DEV_KEY }, ...init });

  it('répond comme l’API de Supabase, avec les vraies fonctions SQL', async () => {
    const found = await (await rpc('search_players', { q: 'elodie' })).json();
    expect(found[0]).toMatchObject({ name: 'Élodie du 13', tag: 'EUW' });
    const profile = await (await rpc('player_profile', { riot_name: 'Élodie du 13', riot_tag: 'EUW', take: 5 })).json();
    expect(profile.matches).toHaveLength(5);
    const post = await fetch(`${server.url}/rest/v1/rpc/coverage`, { method: 'POST', headers: { apikey: DEV_KEY }, body: '{}' });
    expect(await post.json()).toMatchObject({ matches: 40 });
  });
  it('refuse une mauvaise clé et l’écriture avec la clé publiable', async () => {
    expect((await rpc('coverage', {}, { headers: { apikey: 'autre' } })).status).toBe(401);
    expect((await rpc('save_matches', {}, { method: 'POST', body: '{"payload":[]}' })).status).toBe(401);
  });
  it('joue les cas de la mise à jour : à jour, clé refusée, inconnu, débit, panne', async () => {
    const refresh = async (name: string) => {
      const res = await fetch(`${server.url}/functions/v1/player`, {
        method: 'POST', headers: { apikey: DEV_KEY }, body: JSON.stringify({ name, tag: 'EUW' }),
      });
      return (await res.json()).status;
    };
    expect(await refresh('Élodie du 13')).toBe('ok');
    expect(await refresh('Cle Expiree')).toBe('key');
    expect(await refresh('Debit Atteint')).toBe('busy');
    expect(await refresh('Riot En Panne')).toBe('down');
    expect(await refresh('Personne Ici')).toBe('unknown');
    expect((await rpc('search_players', { q: 'base en pause' })).status).toBe(503);
  });
});
