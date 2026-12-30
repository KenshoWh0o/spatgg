import { parseRiotId } from '@/lib/players/address';
import { db } from '@/lib/players/server';

/**
 * Va chercher chez Riot les dernières parties d'un joueur. Le débit est tenu par la base (`take_riot_calls`), pour
 * tous les visiteurs à la fois ; une autre page web ne peut pas déclencher d'appel.
 */
export async function POST(request: Request) {
  if ((request.headers.get('sec-fetch-site') ?? 'same-origin') !== 'same-origin') return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => null)) as { name?: unknown; tag?: unknown } | null;
  const player = parseRiotId(`${body?.name ?? ''}#${body?.tag ?? ''}`);
  if (!player) return Response.json({ status: 'unknown' }, { status: 400 });
  return Response.json(await db.refresh(player));
}
