import type { IconName } from '@/components/icons/Icon';

export type NavKey = 'home' | 'meta' | 'stats' | 'profile' | 'emblems' | 'tools';

export type NavItem = { key: NavKey; href: string; icon: IconName; match: string };

/** Les 4 onglets de la barre mobile (cahier des charges, « Navigation »). */
export const TAB_ITEMS: NavItem[] = [
  { key: 'meta', href: '/meta', icon: 'meta', match: '/meta' },
  { key: 'stats', href: '/stats', icon: 'stats', match: '/stats' },
  { key: 'profile', href: '/profile', icon: 'profile', match: '/profile' },
  { key: 'emblems', href: '/emblems', icon: 'emblems', match: '/emblems' },
];

/** Barre du haut sur ordinateur (maquette Méta ordinateur). */
export const TOP_ITEMS: NavItem[] = [
  { key: 'home', href: '/', icon: 'meta', match: '/' },
  ...TAB_ITEMS,
  { key: 'tools', href: '/tools/planner', icon: 'planner', match: '/tools' },
];

export function isActive(pathname: string, match: string) {
  if (match === '/') return pathname === '/';
  return pathname === match || pathname.startsWith(`${match}/`);
}
