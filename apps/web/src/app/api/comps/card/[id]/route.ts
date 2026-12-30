import type { NextRequest } from 'next/server';
import { getTranslations } from 'next-intl/server';
import { askedLocale, noCard, sendCard } from '@/lib/cards/answer';
import { compCard } from '@/lib/cards/comp';
import { compById, statsVisible } from '@/lib/comps';

/** Aperçu de lien d'une compo : `?locale=fr`. Il ne change qu'avec les statistiques : gardé une journée. */
export async function GET(request: NextRequest, { params }: RouteContext<'/api/comps/card/[id]'>) {
  const comp = compById.get((await params).id);
  if (!comp || !statsVisible) return noCard();
  const locale = askedLocale(request);
  return sendCard(await compCard(comp, locale, await getTranslations({ locale, namespace: 'comp' })), 3600, 86400);
}
