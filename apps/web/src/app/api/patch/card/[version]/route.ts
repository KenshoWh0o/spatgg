import type { NextRequest } from 'next/server';
import { getTranslations } from 'next-intl/server';
import { askedLocale, noCard, sendCard } from '@/lib/cards/answer';
import { patchCard } from '@/lib/cards/patch';
import { patchOf } from '@/lib/patch-view';

/** Récapitulatif d'un patch sorti : `?locale=fr`. Aperçu de lien et bouton « Télécharger l'image ». */
export async function GET(request: NextRequest, { params }: RouteContext<'/api/patch/card/[version]'>) {
  const patch = patchOf((await params).version);
  // Un patch à venir n'a pas d'image : elle circulerait encore une fois la liste changée.
  if (!patch || patch.upcoming) return noCard();
  const locale = askedLocale(request);
  return sendCard(await patchCard(patch.diff, locale, await getTranslations({ locale })), 3600, 86400);
}
