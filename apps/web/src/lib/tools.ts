import type { IconName } from '@/components/icons/Icon';

/** Les outils, du plus au moins utile pendant une partie : la rubrique Outils s'ouvre sur le premier. */
export const TOOLS = [
  { key: 'items', href: '/tools/items', icon: 'items' },
  { key: 'reroll', href: '/tools/reroll', icon: 'reroll' },
  { key: 'openings', href: '/tools/openings', icon: 'encounters' },
  { key: 'unlocks', href: '/tools/openings#debloquer', icon: 'unlocks' },
  { key: 'planner', href: '/tools/planner', icon: 'planner' },
] as const satisfies readonly { key: string; href: string; icon: IconName }[];
