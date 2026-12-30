import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEV_KEY, startDevServer, type DevServer } from '@spatgg/players/dev';
import { fakeMatches } from '@spatgg/players/fake';
import { playersDb, type PlayersDb } from '@/lib/players/db';

let server: DevServer;
let db: PlayersDb;

beforeAll(async () => {
  server = await startDevServer({ port: 0, matches: fakeMatches(30) });
  db = playersDb({ url: server.url, key: DEV_KEY });
}, 60_000);
afterAll(() => server.close());

describe('base des joueurs', () => {
  it('propose les joueurs dont le nom commence par le texte', async () => {
    const answer = await db.search('elod');
    expect(answer.ok).toBe(true);
    expect(answer.ok && answer.data.map((p) => p.name)).toContain('Élodie du 13');
  });

  it('donne une fiche sans tenir compte des majuscules, et null pour un inconnu', async () => {
    const known = await db.profile({ name: 'élodie DU 13', tag: 'euw' }, 5);
    expect(known.ok && known.data!.player.name).toBe('Élodie du 13');
    expect(known.ok && known.data!.matches).toHaveLength(5);
    expect(await db.profile({ name: 'Personne', tag: 'EUW' }, 5)).toEqual({ ok: true, data: null });
  });

  it('donne les huit plateaux d’une partie', async () => {
    const profile = await db.profile({ name: 'Élodie du 13', tag: 'EUW' }, 1);
    const lobby = await db.lobby(profile.ok ? profile.data!.matches[0].id : '');
    expect(lobby.ok && lobby.data!.boards).toHaveLength(8);
    expect(await db.lobby('EUW1_0')).toEqual({ ok: true, data: null });
  });

  it('compte ce qu’on connaît et classe les moyennes', async () => {
    const known = await db.coverage();
    expect(known.ok && known.data.matches).toBe(30);
    const top = await db.top(5, 3);
    expect(top.ok && top.data).toHaveLength(3);
  });

  it('rapporte la réponse de Riot telle quelle', async () => {
    expect(await db.refresh({ name: 'Élodie du 13', tag: 'EUW' })).toMatchObject({ status: 'ok', added: 0 });
    expect(await db.refresh({ name: 'Cle Expiree', tag: 'EUW' })).toEqual({ status: 'key' });
    expect(await db.refresh({ name: 'Debit Atteint', tag: 'EUW' })).toEqual({ status: 'busy', wait: 42_000 });
  });
});

describe('base des joueurs absente', () => {
  it('le dit sans lever d’erreur : projet arrêté, clé refusée, adresse muette', async () => {
    expect(await db.search('base en pause')).toEqual({ ok: false });
    expect(await playersDb({ url: server.url, key: 'autre' }).coverage()).toEqual({ ok: false });
    expect(await playersDb({ url: 'http://127.0.0.1:9', key: DEV_KEY }).coverage()).toEqual({ ok: false });
  });

  it('n’attend pas sans fin', async () => {
    const mute = http.createServer(() => {});
    await new Promise<void>((done) => mute.listen(0, done));
    const slow = playersDb({ url: `http://127.0.0.1:${(mute.address() as AddressInfo).port}`, key: DEV_KEY, patience: 60 });
    expect(await slow.coverage()).toEqual({ ok: false });
    expect(await slow.refresh({ name: 'a', tag: 'b' })).toEqual({ status: 'down' });
    mute.closeAllConnections();
    mute.close();
  });

  it('sans la fonction de mise à jour, dit que la liaison avec Riot est fermée', async () => {
    const empty = http.createServer((_, res) => res.writeHead(404).end('{}'));
    await new Promise<void>((done) => empty.listen(0, done));
    const off = playersDb({ url: `http://127.0.0.1:${(empty.address() as AddressInfo).port}`, key: DEV_KEY });
    expect(await off.refresh({ name: 'a', tag: 'b' })).toEqual({ status: 'key' });
    empty.close();
  });
});
