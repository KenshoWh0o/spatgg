import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { buildSearchIndex } from '@/lib/search-index';

/** Index de la recherche, une version par langue, prérendue au build : le navigateur la télécharge comme un fichier statique. */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<'/api/search/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return new Response('Not found', { status: 404 });
  return Response.json(buildSearchIndex(locale));
}
