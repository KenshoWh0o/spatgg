import type { Tier } from '@spatgg/stats';
import type { IconName } from '@/components/icons/Icon';
import type { UnitView } from '@/components/stage/Portrait';

/** Les cinq outils, du plus au moins utile pendant une partie : la rubrique Outils s'ouvre sur le premier. */
export const TOOLS = [
  { key: 'items', href: '/tools/items', icon: 'items' },
  { key: 'reroll', href: '/tools/reroll', icon: 'reroll' },
  { key: 'openings', href: '/tools/openings', icon: 'encounters' },
  { key: 'unlocks', href: '/tools/unlocks', icon: 'unlocks' },
  { key: 'planner', href: '/tools/planner', icon: 'planner' },
] as const satisfies readonly { key: string; href: string; icon: IconName }[];
export type ToolKey = (typeof TOOLS)[number]['key'];

/** Une compo citée par un outil. Ses données ne l'écrivent qu'une fois : les lignes n'en gardent que l'identifiant. */
export type CompBrief = { lead: string; trait: string | null; tier: Tier; unit: UnitView };
