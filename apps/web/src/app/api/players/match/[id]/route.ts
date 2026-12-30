import type { NextRequest } from 'next/server';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { parsePlayerSlug } from '@/lib/players/address';
import { matchView } from '@/lib/players/match';
import { db } from '@/lib/players/server';

/** Les huit plateaux d'une partie, relus pour le joueur `player` (« Nom-TAG »), dans la langue demandée. */
export async function GET(request: NextRequest, { params }: RouteContext<'/api/players/match/[id]'>) {
  const { id } = await params;
  const locale = request.nextUrl.searchParams.get('locale');
  const answer = await db.lobby(id);
  if (!answer.ok) return Response.json({ error: 'base' }, { status: 503 });
  if (!answer.data) return Response.json({ error: 'inconnue' }, { status: 404 });
  const who = parsePlayerSlug(request.nextUrl.searchParams.get('player') ?? '');
  return Response.json(matchView(answer.data, who, hasLocale(routing.locales, locale) ? locale : routing.defaultLocale), {
    headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600' },
  });
}
