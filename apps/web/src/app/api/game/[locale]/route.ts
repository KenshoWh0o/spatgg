import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { buildClientGame } from '@/lib/client-game';

/**
 * Données de la palette de recherche et des infobulles, une version par langue. Prérendues au build
 * (aucune donnée de requête) : le navigateur les télécharge comme un fichier statique.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<'/api/game/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return new Response('Not found', { status: 404 });
  return Response.json(buildClientGame(locale));
}
