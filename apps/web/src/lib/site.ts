import type { MetadataRoute } from 'next';
import { stats } from './comps';
import { itemHref, traitHref, unitHref } from './slugs';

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
 * Où écrire pour faire retirer un profil : SPATGG_CONTACT, une adresse e-mail ou une page en https. Sans elle, la page
 * Données et vie privée n'annonce aucun contact.
 */
export function contactOf(env: Record<string, string | undefined> = process.env): { text: string; href: string } | null {
  const given = env.SPATGG_CONTACT?.trim() ?? '';
  if (/^[^\s@:]+@[^\s@:]+\.[^\s@:]+$/.test(given)) return { text: given, href: `mailto:${given}` };
  return /^https:\/\/\S+$/.test(given) ? { text: given.replace(/^https:\/\//, ''), href: given } : null;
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

/** Pages sans chiffres de parties : pas de date de mise à jour. */
const UNDATED = ['/players', '/patch', '/tools', '/tools/planner', '/tools/items', '/tools/reroll', '/tools/openings', '/about'];

/**
 * Pages du plan du site. Celles qui montrent des chiffres de parties portent la date du dernier calcul des stats.
 * Les profils de joueurs n'y sont jamais : on ne propose pas une liste de personnes aux moteurs de recherche.
 */
function sitemapPages(): { path: string; lastModified?: string }[] {
  const lastModified = stats.meta.generatedAt;
  const dated = [
    '',
    '/meta',
    ...stats.comps.map((comp) => `/meta/${comp.id}`),
    '/have',
    '/stats',
    '/stats/items',
    '/stats/traits',
    '/stats/augments',
    ...stats.units.map((unit) => unitHref(unit.id)),
    ...stats.items.map((item) => itemHref(item.id)),
    ...stats.traits.map((trait) => traitHref(trait.id)),
  ];
  return [...dated.map((path) => ({ path, lastModified })), ...UNDATED.map((path) => ({ path }))];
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
