/**
 * Fonction Edge « player » : met à jour un joueur depuis l'API Riot. POST {name, tag} → RefreshResult.
 *
 * C'est le seul endroit du projet qui lit la clé Riot : secret RIOT_API_KEY, saisi dans le tableau de bord Supabase.
 * RIOT_PER_SECOND et RIOT_PER_TWO_MINUTES relèvent les limites quand la clé change (20 et 100 par défaut : clé de
 * développement ou personnelle). Appelée par le serveur du site avec la clé publiable, jamais par le navigateur.
 */
import { refreshPlayer, type Database } from '../../../packages/players/src/refresh.ts';

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (req: Request) => Promise<Response>): void };

const env = (name: string) => Deno.env.get(name) ?? '';
const keys = (name: string) => JSON.parse(env(name) || '{}') as Record<string, string>;
const secret = keys('SUPABASE_SECRET_KEYS').default ?? env('SUPABASE_SERVICE_ROLE_KEY');
const callers = new Set([...Object.values(keys('SUPABASE_PUBLISHABLE_KEYS')), env('SUPABASE_ANON_KEY'), secret].filter(Boolean));

async function rpc<T>(name: string, args: object): Promise<T> {
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: secret, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} : HTTP ${res.status} ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}
const db: Database = {
  takeCalls: (calls) =>
    rpc('take_riot_calls', {
      calls,
      per_second: Number(env('RIOT_PER_SECOND')) || 20,
      per_two_minutes: Number(env('RIOT_PER_TWO_MINUTES')) || 100,
    }),
  savePlayer: (payload) => rpc('save_player', { payload }),
  missing: (account, match_ids) => rpc('missing_matches', { account, match_ids }),
  saveMatches: (payload) => rpc('save_matches', { payload }),
  ignore: (match_ids) => rpc('ignore_matches', { match_ids }),
};

const label = (value: unknown, max: number) => (typeof value === 'string' && value.trim().length <= max ? value.trim() : '');

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'POST {name, tag}' }, { status: 405 });
  if (!callers.has(req.headers.get('apikey') ?? '')) return Response.json({ error: 'apikey' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { name?: unknown; tag?: unknown } | null;
  const who = { name: label(body?.name, 32), tag: label(body?.tag, 16) };
  if (!who.name || !who.tag) return Response.json({ error: '{name, tag}' }, { status: 400 });
  try {
    return Response.json(await refreshPlayer(who, { key: env('RIOT_API_KEY'), db }));
  } catch (error) {
    console.error(error);
    return Response.json({ status: 'down' });
  }
});
