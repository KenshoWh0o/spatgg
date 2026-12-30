import type { IconName } from '@/components/icons/Icon';

export type NavKey = 'meta' | 'have' | 'players' | 'stats' | 'patch' | 'tools';
export type NavItem = { key: NavKey; href: string; icon: IconName };

/** Une entrée par question du joueur (Méta, J'ai quoi ?, Joueurs, Patch), puis les deux soutiens. */
export const NAV_ITEMS: NavItem[] = [
  { key: 'meta', href: '/meta', icon: 'meta' },
  { key: 'have', href: '/have', icon: 'have' },
  { key: 'players', href: '/players', icon: 'players' },
  { key: 'stats', href: '/stats', icon: 'stats' },
  { key: 'patch', href: '/patch', icon: 'patch' },
  { key: 'tools', href: '/tools', icon: 'tools' },
];

/** Barre du bas sur téléphone : cinq onglets ; la page Outils mène aussi au patch. */
export const TAB_ITEMS: NavItem[] = NAV_ITEMS.filter((item) => item.key !== 'patch');

/** `pathname` nul : adresse pas encore connue, rien n'est allumé. */
export function isActive(pathname: string | null, href: string) {
  return pathname === href || !!pathname?.startsWith(`${href}/`);
}
