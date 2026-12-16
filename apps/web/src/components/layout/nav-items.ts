import type { IconName } from '@/components/icons/Icon';

export type NavKey = 'home' | 'meta' | 'stats' | 'emblems' | 'tools';

export type NavItem = { key: NavKey; href: string; icon: IconName; match: string };

/**
 * Les 4 onglets de la barre du bas sur mobile. Le profil n'y figure plus tant que la page n'existe pas
 * (sa route /profile reste joignable par son adresse) ; les outils prennent sa place.
 */
export const TAB_ITEMS: NavItem[] = [
  { key: 'meta', href: '/meta', icon: 'meta', match: '/meta' },
  { key: 'stats', href: '/stats', icon: 'stats', match: '/stats' },
  { key: 'emblems', href: '/emblems', icon: 'emblems', match: '/emblems' },
  { key: 'tools', href: '/tools/planner', icon: 'planner', match: '/tools' },
];

/** Barre du haut sur ordinateur : l'accueil, puis les mêmes onglets. */
export const TOP_ITEMS: NavItem[] = [{ key: 'home', href: '/', icon: 'meta', match: '/' }, ...TAB_ITEMS];

export function isActive(pathname: string, match: string) {
  if (match === '/') return pathname === '/';
  return pathname === match || pathname.startsWith(`${match}/`);
}
