/**
 * Tout ce que montre la fiche d'une compo, dans l'ordre des décisions : qui porte, quel plateau, quels objets,
 * quand monter, que faire si ça ne vient pas, ce qui la rend meilleure, et ce que le patch lui a fait.
 */
import type { Comp, Lever } from '@spatgg/stats';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { ArtView } from '@/components/stage/StageArt';
import type { TraitView } from '@/components/stage/TraitMark';
import { changesOf, changeView, type ChangeView } from './changes';
import { compNames, comps, compTeamCode, mainBoard, styleCost, styleKey, type StyleKey } from './comps';
import { championById, itemById, traitById } from './game';
import { levelPlan, type LevelPlan } from './leveling';
import { pivots } from './pivots';
import { BOARD_COLS, computeTraits, type BoardUnit } from './planner';
import { compBoard, plannerChampion, plannerHref, plannerTrait } from './planner-catalog';
import { oddsAt, rerollCost, type RerollCost } from './pool';
import { unitHref } from './slugs';
import { isSure, trendOf, type Trend } from './trend';
import { artView, itemView, traitView, unitView } from './views';

/** `from` : les deux composants qui font l'objet. */
export type MadeItem = ItemView & { from?: string[] };
/** `traits` : ce qui allume cette unité, ses traits et ceux que ses emblèmes lui donnent. `href` : sa page. */
export type SeatView = { unit: UnitView; href: string; stars: number; items: ItemView[]; row: number; col: number; traits: string[] };
export type ActiveTrait = { trait: TraitView; count: number; style: number };
/** `planner` : l'adresse qui ouvre ce plateau dans le planificateur. `code` : à coller dans le jeu ; null s'il en manque un morceau. */
export type BoardView = {
  level: number;
  n: number;
  avg: number;
  units: SeatView[];
  traits: ActiveTrait[];
  planner: string;
  code: string | null;
};
export type CarrierView = {
  unit: UnitView;
  href: string;
  role: 'carry' | 'tank';
  /** Vide quand aucun trio n'est assez joué : il reste alors `items`, du plus au moins porté. */
  builds: { items: MadeItem[]; n: number; avg: number; rate: number }[];
  /** `sure` : l'écart dépasse la marge d'erreur à 95 %. */
  items: { item: MadeItem; n: number; avg: number; rate: number; delta: number; sure: boolean }[];
};
export type StarShare = { star: number; n: number; avg: number; share: number };
export type CompSheet = {
  names: ReturnType<typeof compNames>;
  style: StyleKey;
  arts: ArtView[];
  boards: BoardView[];
  /** Indice du plateau à ouvrir : niveau le plus souvent atteint. */
  mainBoard: number;
  carriers: CarrierView[];
  components: { item: ItemView; perBoard: number }[];
  plan: LevelPlan;
  /** À chaque étape de la montée, chance qu'une case de la boutique montre le coût que le style dit de chercher. */
  odds: { cost: number; at: Record<number, number> };
  reroll: RerollCost | null;
  misses: { unit: UnitView; stars: StarShare[] }[];
  levels: { level: number; n: number; avg: number; share: number }[];
  levers: (Omit<Lever, 'id' | 'holder'> & { unit: UnitView | null; item: ItemView | null; holder: UnitView | null })[];
  early: UnitView[];
  pivots: { comp: Comp; names: ReturnType<typeof compNames>; shared: UnitView[]; unit: UnitView }[];
  trend: Trend | null;
  changes: ChangeView[];
};

function madeItem(id: string, locale: string): MadeItem {
  const from = itemById.get(id)?.recipe;
  return { ...itemView(id, locale), ...(from && { from }) };
}

const plannerChampions = new Map([...championById.values()].map((c) => [c.id, plannerChampion(c, 'en')]));
const plannerTraits = new Map([...traitById.values()].map((t) => [t.id, plannerTrait(t, 'en')]));

/** Traits actifs d'un plateau, du plus haut palier au plus bas ; les traits propres à un champion n'y sont pas. */
export function activeTraits(units: { id: string; star: number }[], locale: string): ActiveTrait[] {
  const board = units.map((u): BoardUnit => ({ id: u.id, stars: Math.min(Math.max(u.star, 1), 3) as 1 | 2 | 3 }));
  return computeTraits(board, plannerChampions, plannerTraits)
    .filter((s) => s.active >= 0 && !s.trait.unique)
    .map((s) => ({ trait: traitView(s.trait.id, locale), count: s.count, style: s.style }));
}

/** Le même objet pour le même identifiant : montré dix fois sur la page, un champion ne part qu'une fois au navigateur. */
function once<T>(view: (id: string) => T): (id: string) => T {
  const seen = new Map<string, T>();
  return (id) => seen.get(id) ?? (seen.set(id, view(id)), seen.get(id)!);
}

/** Part des plateaux pleins où un porteur a l'objet, en dessous de laquelle on ne le montre pas. */
const HELD = 0.03;
/** Unités de la compo : présentes dans au moins ce tiers des plateaux. */
const CORE = 0.3;

export function compSheet(comp: Comp, locale: string): CompSheet {
  const names = compNames(comp, locale);
  const main = mainBoard(comp);
  const units = once((id) => unitView(id, locale));
  const items = once((id) => madeItem(id, locale));

  const boards = comp.boards.map((board): BoardView => {
    const placed = compBoard(comp, board);
    return {
      level: board.level,
      n: board.n,
      avg: board.avg,
      units: placed.flatMap((u, cell) =>
        u
          ? [
              {
                unit: units(u.id),
                href: unitHref(u.id),
                stars: u.stars,
                items: (u.items ?? []).map(items),
                row: Math.floor(cell / BOARD_COLS),
                col: cell % BOARD_COLS,
                traits: [...(championById.get(u.id)?.traits ?? []), ...(u.items ?? []).flatMap((id) => itemById.get(id)?.trait ?? [])],
              },
            ]
          : [],
      ),
      traits: activeTraits(board.units, locale),
      planner: plannerHref(placed),
      code: compTeamCode({ boards: [board] }),
    };
  });

  const carriers = comp.carriers.map(
    (carrier): CarrierView => ({
      unit: units(carrier.id),
      href: unitHref(carrier.id),
      role: carrier.role,
      builds: carrier.builds
        .slice(0, 3)
        .map((b) => ({ items: b.items.map(items), n: b.n, avg: b.avg, rate: b.rate })),
      items: carrier.items
        .filter((i) => i.rate >= HELD)
        .slice(0, 8)
        .map((i) => ({ item: items(i.id), n: i.n, avg: i.avg, rate: i.rate, delta: i.delta, sure: isSure(i.delta, i.n) })),
    }),
  );

  const plan = levelPlan(comp);
  const style = styleKey(comp);
  const cost = styleCost(style);
  const reroll =
    comp.style === 'reroll'
      ? rerollCost(comp.carry, plan.reroll, { owned: 5, target: 9, taken: 4 })
      : rerollCost(comp.carry, plan.rolldown, { owned: 0, target: 3, taken: 3 });

  const misses = comp.carriers
    .filter((c) => c.role === 'carry' && c.stars.length > 1)
    .slice(0, 2)
    .map((c) => {
      const total = c.stars.reduce((sum, s) => sum + s.n, 0);
      return {
        unit: unitView(c.id, locale),
        stars: [...c.stars].sort((a, b) => a.star - b.star).map((s) => ({ ...s, share: s.n / total })),
      };
    });

  const total = comp.levels.reduce((sum, l) => sum + l.n, 0);
  const arts = [
    ...new Set([
      comp.carry,
      ...(comp.partner ? [comp.partner] : []),
      ...comp.carriers.filter((c) => c.role === 'carry').map((c) => c.id),
      ...comp.carriers.map((c) => c.id),
    ]),
  ].slice(0, 3);

  return {
    names,
    style,
    arts: arts.map(artView),
    boards,
    mainBoard: comp.boards.indexOf(main),
    carriers,
    components: [...comp.components]
      .sort((a, b) => b.perBoard - a.perBoard)
      .filter((c) => c.perBoard >= 0.3)
      .map((c) => ({ item: itemView(c.id, locale), perBoard: c.perBoard })),
    plan,
    odds: { cost, at: Object.fromEntries(plan.steps.map((s) => [s.level, oddsAt(s.level)[cost - 1] / 100])) },
    reroll,
    misses,
    levels: comp.levels.map((l) => ({ ...l, share: l.n / total })),
    levers: comp.levers.map(({ id, holder, ...lever }) => ({
      ...lever,
      unit: lever.kind === 'unit' ? unitView(id, locale) : null,
      item: lever.kind === 'unit' ? null : itemView(id, locale),
      holder: holder ? unitView(holder, locale) : null,
    })),
    early: comp.units
      .filter((u) => u.freq >= CORE && (championById.get(u.id)?.cost ?? 9) <= 2)
      .map((u) => unitView(u.id, locale)),
    pivots: pivots(comp, comps).map((p) => {
      const other = comps.find((c) => c.id === p.id)!;
      return {
        comp: other,
        names: compNames(other, locale),
        shared: p.shared.map((id) => unitView(id, locale)),
        unit: unitView(other.carry, locale),
      };
    }),
    trend: trendOf(comp),
    changes: changesOf(comp).map(({ id }) => changeView(id, locale)).filter((change) => change !== null),
  };
}
