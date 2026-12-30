import type { NextRequest } from 'next/server';
import { getTranslations } from 'next-intl/server';
import { askedLocale, noCard, sendCard } from '@/lib/cards/answer';
import { playerCard } from '@/lib/cards/player';
import { parseEither } from '@/lib/players/address';
import { profileView } from '@/lib/players/profile';
import { db } from '@/lib/players/server';

/** Carte d'un joueur en image : `?player=Nom-TAG&locale=fr`. Aperçu de lien et bouton « Télécharger la carte ». */
export async function GET(request: NextRequest) {
  const locale = askedLocale(request);
  const who = parseEither(request.nextUrl.searchParams.get('player') ?? undefined);
  const answer = who ? await db.profile(who, 100) : null;
  if (answer && !answer.ok) return Response.json({ error: 'base' }, { status: 503 });
  if (!answer?.data) return noCard();
  return sendCard(await playerCard(profileView(answer.data, locale), locale, await getTranslations({ locale, namespace: 'player' })), 300, 3600);
}
