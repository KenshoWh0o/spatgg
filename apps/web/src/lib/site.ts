import type { MetadataRoute } from 'next';
import { CATEGORIES, categoryHref } from './stats-categories';
import { compSlug, stats } from './stats';

/**
 * Interrupteur unique du lancement public. Tant qu'il vaut false (bêta), chaque page dit « noindex, nofollow »
 * et robots.txt n'annonce pas le plan du site ; à true, les deux s'ouvrent ensemble.
 */
export const INDEXABLE = false;

const FALLBACK_URL = 'https://spatgg.vercel.app';

/**
 * Adresse publique du site, sans barre finale, pour les liens absolus (image de partage, plan du site) :
 * SITE_URL quand on la donne (futur domaine), sinon le domaine de production que Vercel donne au projet
 * (VERCEL_PROJECT_PRODUCTION_URL, écrit sans https://), sinon spatgg.vercel.app. Jamais un domaine qui ne
 * répond pas : l'image d'un lien partagé (Discord, X…) se chargerait depuis une adresse morte.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const given = env.SITE_URL?.trim();
  if (given) return given.replace(/\/+$/, '');
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, '')}`;
  return FALLBACK_URL;
}

/**
 * robots.txt : tout est ouvert aux robots, y compris /api (les pages y chargent les données du jeu, qu'un moteur
 * doit pouvoir lire pour les afficher) ; c'est la balise « noindex » des pages qui les tient hors des résultats
 * pendant la bêta, et un robot ne la lit que s'il a le droit d'ouvrir la page. Le plan du site n'est annoncé
 * qu'une fois le site indexable.
 */
export function robotsFile(indexable: boolean, base: string): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(indexable ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}

/** Outils (dossiers de src/app/[locale]/tools), sans chiffres de parties : pas de date de mise à jour. */
const TOOLS = ['planner', 'items', 'reroll', 'encounters'];

/**
 * Pages du plan du site. Celles qui montrent des chiffres de parties portent la date du dernier calcul des
 * stats ; le profil (pas encore ouvert) et la page interne de la charte n'y sont pas.
 */
function sitemapPages(): { path: string; lastModified?: string }[] {
  const lastModified = stats.meta.generatedAt;
  return [
    { path: '', lastModified },
    { path: '/meta', lastModified },
    ...stats.comps.map((comp) => ({ path: `/meta/${compSlug(comp)}`, lastModified })),
    ...CATEGORIES.map((category) => ({ path: categoryHref(category), lastModified })),
    { path: '/emblems', lastModified },
    ...TOOLS.map((tool) => ({ path: `/tools/${tool}` })),
  ];
}

/** Plan du site : chaque page en français (racine) et en anglais (/en), chacune reliée à l'autre (hreflang). */
export function sitemapEntries(base: string): MetadataRoute.Sitemap {
  return sitemapPages().flatMap(({ path, lastModified }) => {
    const languages = { fr: `${base}${path}`, en: `${base}/en${path}` };
    return [languages.fr, languages.en].map((url) => ({
      url,
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages },
    }));
  });
}
