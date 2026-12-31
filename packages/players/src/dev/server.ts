/**
 * Fausse Supabase locale : les vraies fonctions SQL du projet (PGlite), derrière la même adresse que l'API.
 *
 *   pnpm players:dev                       joueurs inventés, port 3399
 *   MATCHES_DIR=a,b pnpm players:dev       parties téléchargées par `stats:collect`
 *
 * Puis `SUPABASE_URL=http://localhost:3399 SUPABASE_PUBLISHABLE_KEY=cle-locale pnpm dev`.
 * Certains noms jouent un cas : « Cle Expiree », « Debit Atteint », « Riot En Panne », et une recherche ou un profil
 * dont le nom commence par « base en pause » répond comme un projet Supabase arrêté.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { compactMatch, type MatchPayload, type RefreshResult, type RiotMatch } from '../index.ts';
import { fakeMatches, fakeRanks } from './fake-matches.ts';

export const DEV_KEY = 'cle-locale';
/** Clé qui ouvre aussi les fonctions d'écriture, pour essayer la fonction Edge en local. */
export const DEV_SECRET = 'cle-secrete-locale';
export type DevServer = { url: string; close(): Promise<void> };

const migration = new URL('../../../../supabase/migrations/20261230000000_players.sql', import.meta.url);
/** Fonctions lisibles avec la clé publiable, et type de leurs arguments. */
const READ: Record<string, Record<string, string>> = {
  search_players: { q: 'text' },
  player_profile: { riot_name: 'text', riot_tag: 'text', take: 'integer', before: 'bigint' },
  match_lobby: { match_id: 'text' },
  top_players: { min_games: 'integer', take: 'integer' },
  coverage: {},
};
const WRITE: Record<string, Record<string, string>> = {
  save_matches: { payload: 'jsonb' },
  save_player: { payload: 'jsonb' },
  missing_matches: { account: 'text', match_ids: 'text[]' },
  ignore_matches: { match_ids: 'text[]' },
  take_riot_calls: { calls: 'integer', per_second: 'integer', per_two_minutes: 'integer' },
};
const CASES: Record<string, RefreshResult> = {
  'Cle Expiree': { status: 'key' },
  'Debit Atteint': { status: 'busy', wait: 42_000 },
  'Riot En Panne': { status: 'down' },
};

export async function startDevServer({
  port,
  matches,
  ranks = [],
}: {
  port: number;
  matches: MatchPayload[];
  ranks?: ReturnType<typeof fakeRanks>;
}): Promise<DevServer> {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;`);
  await db.exec(fs.readFileSync(migration, 'utf8'));
  for (let i = 0; i < matches.length; i += 100) {
    await db.query('select public.save_matches($1::jsonb)', [JSON.stringify(matches.slice(i, i + 100))]);
  }
  for (const rank of ranks) await db.query('select public.save_player($1::jsonb)', [JSON.stringify(rank)]);
  await db.exec('analyze');

  const call = async (name: string, args: Record<string, unknown>) => {
    const types = READ[name] ?? WRITE[name];
    const given = Object.keys(args).filter((k) => k in types);
    const list = given.map((k, i) => `${k} => $${i + 1}::${types[k]}`).join(', ');
    const { rows } = await db.query<{ r: unknown }>(`select public.${name}(${list}) r`, given.map((k) => (types[k] === 'jsonb' ? JSON.stringify(args[k]) : args[k])));
    return rows[0].r;
  };
  const server = http.createServer(async (req, res) => {
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let text = '';
      for await (const chunk of req) text += chunk;
      const args = { ...Object.fromEntries(url.searchParams), ...(text ? JSON.parse(text) : {}) } as Record<string, string>;
      const secret = req.headers.apikey === DEV_SECRET;
      if (!secret && req.headers.apikey !== DEV_KEY) return reply(401, { message: 'Invalid API key' });
      if (url.pathname === '/functions/v1/player') {
        const known = (await call('player_profile', { riot_name: args.name, riot_tag: args.tag, take: 1 })) as { player: { name: string; tag: string } } | null;
        const result: RefreshResult =
          CASES[args.name] ?? (known ? { status: 'ok', name: known.player.name, tag: known.player.tag, added: 0, left: 0 } : { status: 'unknown' });
        return reply(200, result);
      }
      const name = url.pathname.replace('/rest/v1/rpc/', '');
      if (!(name in READ) && !(secret && name in WRITE)) return reply(401, { message: `permission denied for function ${name}` });
      if ((args.q ?? args.riot_name)?.toLowerCase().startsWith('base en pause')) return reply(503, { message: 'Project paused' });
      return reply(200, await call(name, args));
    } catch (error) {
      return reply(500, { message: String(error) });
    }
  });
  await new Promise<void>((done) => server.listen(port, done));
  const { port: bound } = server.address() as { port: number };
  return {
    url: `http://localhost:${bound}`,
    close: async () => {
      await new Promise((done) => server.close(done));
      await db.close();
    },
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const dirs = (process.env.MATCHES_DIR ?? '').split(',').filter(Boolean);
  const real = dirs.flatMap((dir) =>
    fs.readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => {
      const match = compactMatch(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as RiotMatch);
      return match ? [match] : [];
    }),
  );
  const server = await startDevServer({
    port: Number(process.env.PORT ?? 3399),
    ...(real.length ? { matches: real } : { matches: fakeMatches(120), ranks: fakeRanks() }),
  });
  console.log(`Fausse Supabase : ${server.url} (${real.length ? `${real.length} vraies parties` : 'joueurs inventés'})`);
}
