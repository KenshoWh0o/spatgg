import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { haveData } from '@/lib/have-data';

/** Les données de « Mes objets », une version par langue, prérendue au build : téléchargées à la première ouverture du panneau. */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<'/api/have/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return new Response('Not found', { status: 404 });
  return Response.json(haveData(locale));
}
