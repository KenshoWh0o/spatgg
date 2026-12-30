/** Adresses de la première version du site, gardées dans des messages ou des favoris. Lu par next.config.ts. */
const MOVED = {
  '/emblems': '/have',
  '/profile': '/players',
  '/stats/champions': '/stats',
  '/stats/emblems': '/stats/items',
  '/stats/unlocks': '/tools/openings#debloquer',
  '/tools/encounters': '/tools/openings',
};

export const redirects = () =>
  ['', '/en'].flatMap((prefix) =>
    Object.entries(MOVED).map(([from, to]) => ({ source: prefix + from, destination: prefix + to, permanent: true })),
  );
