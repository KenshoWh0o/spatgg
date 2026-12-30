import 'server-only';

import { cacheLife } from 'next/cache';
import { playersDb } from './db';

/**
 * La base des joueurs du site. La clé publiable n'est pas un secret (elle n'ouvre que les fonctions de lecture),
 * mais elle reste ici : le navigateur ne parle qu'au site. La clé Riot, elle, ne quitte jamais Supabase.
 */
export const db = playersDb({
  url: process.env.SUPABASE_URL ?? 'https://vukzxdjqyhmmwqwfqwaq.supabase.co',
  key: process.env.SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_Bwvz-_gzvYdXmIxaKZes5g_dbdtfQsh',
});

/** Une réponse se garde une heure ; une panne, une minute, pour que la page revienne vite. */
const keep = (ok: boolean) => (ok ? cacheLife('hours') : cacheLife({ stale: 30, revalidate: 60, expire: 600 }));

export async function coverage() {
  'use cache';
  const answer = await db.coverage();
  keep(answer.ok);
  return answer;
}

export async function topPlayers(games: number, take: number) {
  'use cache';
  const answer = await db.top(games, take);
  keep(answer.ok);
  return answer;
}
