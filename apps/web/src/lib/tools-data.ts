/** L'accueil des outils : ce que chacun donne en ce moment, prêt à ouvrir d'un geste. */
import type { Tier } from '@spatgg/stats';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import { patches } from './changes';
import { compNames, comps } from './comps';
import { compSheet, type SeatView } from './comp-sheet';
import { components, game, shortName } from './game';
import { NOTHING, tierOdds, type AugmentTier } from './openings';
import { openingsData } from './openings-data';
import { patchFaces } from './patch-view';
import { writePick } from './recipes';
import { rollData, rollHref } from './reroll-data';
import { plansFor, startAsk, unitOf } from './reroll-tool';
import { itemView, unitView } from './views';

const BOARDS = 3;
const THIRDS = 6;

export type ToolsData = {
  boards: { id: string; lead: string; trait: string | null; tier: Tier; href: string; units: SeatView[] }[];
  components: { item: ItemView; short: string; href: string }[];
  /** Champions qu'on monte le plus en 3 étoiles, et la chance que l'outil donne au départ. */
  thirds: { unit: UnitView; href: string; chance: number }[];
  start: { gold: number; owned: number };
  reels: Record<AugmentTier, number>[];
  counts: { encounters: number; unlocks: number };
  patch: { version: string; changes: number; faces: UnitView[] };
};

export function toolsData(locale: string): ToolsData {
  const roll = rollData(locale);
  const asks = roll.popular.slice(0, THIRDS).map((id) => startAsk(unitOf(id, roll)!, roll));
  const { current } = patches;
  return {
    boards: comps.slice(0, BOARDS).map((comp) => {
      const { boards, mainBoard } = compSheet(comp, locale);
      const { lead, trait } = compNames(comp, locale);
      const board = boards[mainBoard];
      return { id: comp.id, lead, trait, tier: comp.tier, href: board.planner, units: board.units };
    }),
    components: components.map((item) => ({
      item: itemView(item.id, locale),
      short: shortName(item, locale),
      href: `/tools/items?${writePick(item.id)}`,
    })),
    thirds: asks.map((ask) => ({ unit: unitView(ask.unit, locale), href: rollHref({ unit: ask.unit }), chance: plansFor(ask, roll)[0].chance })),
    start: { gold: asks[0].gold, owned: asks[0].owned },
    reels: tierOdds(openingsData(locale).series, NOTHING),
    counts: { encounters: game.encounters.length, unlocks: game.unlocks.length },
    patch: { version: current.to, changes: current.changes.length, faces: patchFaces(current).map((id) => unitView(id, locale)) },
  };
}
