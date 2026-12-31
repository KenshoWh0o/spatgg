import type { IconName } from '@/components/icons/Icon';
import { TOOLS } from '@/lib/tools';

export type NavKey = 'meta' | 'stats' | 'players' | 'patch' | 'tools';
/** `root` : l'adresse que partagent ses pages, quand l'entrée s'ouvre sur l'une d'elles. */
export type NavItem = { key: NavKey; href: string; root?: string; icon: IconName };

/** Les cinq entrées du site, dans le même ordre en haut sur ordinateur et en bas au téléphone. */
export const NAV_ITEMS: NavItem[] = [
  { key: 'meta', href: '/meta', icon: 'meta' },
  { key: 'stats', href: '/stats', icon: 'stats' },
  { key: 'players', href: '/players', icon: 'players' },
  { key: 'patch', href: '/patch', icon: 'patch' },
  { key: 'tools', href: TOOLS[0].href, root: '/tools', icon: 'tools' },
];

/** `pathname` nul : adresse pas encore connue, rien n'est allumé. */
export function isActive(pathname: string | null, root: string) {
  return pathname === root || !!pathname?.startsWith(`${root}/`);
}

/** Place de l'entrée ouverte, −1 si la page n'est dans aucune (accueil, à propos). */
export const activeIndex = (pathname: string | null) => NAV_ITEMS.findIndex((item) => isActive(pathname, item.root ?? item.href));

/** D'une fiche à sa liste : elle reprend elle-même la place où on l'a laissée (voir lib/come-back.ts). */
export const keepsPlace = (pathname: string | null, href: string) =>
  !!pathname && ((href === '/meta' && pathname.startsWith('/meta/')) || (href === '/stats' && pathname.startsWith('/stats/champions/')));
