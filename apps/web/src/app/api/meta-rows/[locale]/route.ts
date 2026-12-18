import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { isLowGroup, metaGroups, metaTranslator } from '@/lib/meta-list';
import { stats, statsVisible } from '@/lib/stats';

/**
 * Tiers bas de la page Méta (C, D et compos peu jouées), une version par langue. La page n'envoie que S, A
 * et B ; ces lignes-ci partent quand on les demande (bouton « Afficher » ou recherche). Prérendues au build
 * (aucune donnée de requête) : le navigateur les télécharge comme un fichier statique.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<'/api/meta-rows/[locale]'>) {
  const { locale } = await params;
  if (!statsVisible || !hasLocale(routing.locales, locale)) return new Response('Not found', { status: 404 });
  return Response.json(metaGroups(stats.comps, locale, metaTranslator(locale)).filter((group) => isLowGroup(group.tier)));
}
