import type { NextRequest } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { compCard } from '@/lib/cards/comp';
import { compById, statsVisible } from '@/lib/comps';

/** Aperçu de lien d'une compo : `?locale=fr`. Il ne change qu'avec les statistiques : gardé une journée. */
export async function GET(request: NextRequest, { params }: RouteContext<'/api/comps/card/[id]'>) {
  const comp = compById.get((await params).id);
  if (!comp || !statsVisible) return Response.json({ error: 'inconnue' }, { status: 404 });
  const asked = request.nextUrl.searchParams.get('locale');
  const locale = hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
  const card = await compCard(comp, locale, await getTranslations({ locale, namespace: 'comp' }));
  return new Response(new Uint8Array(card), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
  });
}
