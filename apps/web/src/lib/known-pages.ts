import { comps } from './comps';
import { patchVersions } from './patch-view';
import { REGION } from './players/address';
import { itemBySlug, traitBySlug, unitBySlug } from './slugs';

/**
 * Pages qui existent sous chaque adresse à compléter (/meta/…, /patch/…). next.config.ts écrit cette liste dans le proxy
 * au build : une adresse absente y donne une vraie page 404. La page, elle, répondrait 200 à la première visite, car
 * Next.js envoie le début d'une page avant de la calculer (doc Next.js, loading.js, « Status codes »).
 */
export const knownPages = (): Record<string, string[]> => ({
  '/meta': comps.map((comp) => comp.id),
  '/stats/champions': [...unitBySlug.keys()],
  '/stats/items': [...itemBySlug.keys()],
  '/stats/traits': [...traitBySlug.keys()],
  '/patch': patchVersions(),
  '/players': [REGION, 'compare'],
});
