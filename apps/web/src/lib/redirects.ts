/**
 * Adresses des versions d'avant, gardées dans des messages ou des favoris. Ce qui suit le « ? » est gardé : les objets en
 * main de /have arrivent dans Méta. Lu par next.config.ts.
 */
const MOVED = {
  '/have': '/meta',
  '/emblems': '/meta',
  '/profile': '/players',
  '/stats/champions': '/stats',
  '/stats/emblems': '/stats/items',
  '/stats/unlocks': '/tools/unlocks',
  '/tools': '/tools/items',
  '/tools/encounters': '/tools/openings',
};

export const redirects = () =>
  ['', '/en'].flatMap((prefix) =>
    Object.entries(MOVED).map(([from, to]) => ({ source: prefix + from, destination: prefix + to, permanent: true })),
  );
