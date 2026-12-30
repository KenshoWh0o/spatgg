import type { NextRequest } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { playerCard } from '@/lib/cards/player';
import { parseEither } from '@/lib/players/address';
import { profileView } from '@/lib/players/profile';
import { db } from '@/lib/players/server';

/** Carte d'un joueur en image : `?player=Nom-TAG&locale=fr`. Aperçu de lien et bouton « Télécharger la carte ». */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const asked = searchParams.get('locale');
  const locale = hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
  const who = parseEither(searchParams.get('player') ?? undefined);
  const answer = who ? await db.profile(who, 100) : null;
  if (answer && !answer.ok) return Response.json({ error: 'base' }, { status: 503 });
  if (!answer?.data) return Response.json({ error: 'inconnu' }, { status: 404 });
  const card = await playerCard(profileView(answer.data, locale), locale, await getTranslations({ locale, namespace: 'player' }));
  return new Response(new Uint8Array(card), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300, s-maxage=3600' },
  });
}
