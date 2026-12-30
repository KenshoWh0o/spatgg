/**
 * Tout ce que montre la fiche d'une compo, dans l'ordre des décisions : qui porte, quel plateau, quels objets,
 * quand monter, que faire si ça ne vient pas, ce qui la rend meilleure, et ce que le patch lui a fait.
 */
import type { Comp, Lever } from '@spatgg/stats';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { ArtView } from '@/components/stage/StageArt';
import type { TraitView } from '@/components/stage/TraitMark';
import { layoutBoard } from './board-layout';
import { changeById, changeValues, type ChangeValue } from './changes';
import { compNames, comps, mainBoard, styleKey, type StyleKey } from './comps';
import { championById, itemById, traitById, tr } from './game';
import { levelPlan, type LevelPlan } from './leveling';
import { pivots } from './pivots';
import { oddsAt, rerollCost, type RerollCost } from './pool';
import { computeTraits, type BoardUnit, type PlannerChampion, type PlannerTrait } from './planner';
import { isSure, trendOf, type Trend } from './trend';
import { artView, itemView, traitView, unitView } from './views';

export type SeatView = { unit: UnitView; stars: number; items: ItemView[]; row: number; col: number };
export type ActiveTrait = { trait: TraitView; count: number; style: number };
export type BoardView = { level: number; n: number; avg: number; units: SeatView[]; traits: ActiveTrait[] };
export type CarrierView = {
  unit: UnitView;
  role: 'carry' | 'tank';
  builds: { items: ItemView[]; n: number; avg: number; rate: number }[];
  /** `sure` : l'écart dépasse la marge d'erreur à 95 %. */
  items: { item: ItemView; n: number; avg: number; rate: number; delta: number; sure: boolean }[];
};
export type StarShare = { star: number; n: number; avg: number; share: number };
export type ChangeView = {
  ref: string;
  name: string;
  icon: string;
  direction: string;
  values: ChangeValue[];
  added: boolean;
};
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
  /** Chance en boutique du coût du carry, à chaque étape de la montée. */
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

const plannerChampions = new Map<string, PlannerChampion>(
  [...championById.values()].map((c) => [
    c.id,
    { id: c.id, name: c.name.en, cost: c.cost, traits: c.traits, forms: c.forms, icon: c.icon, code: c.plannerCode },
  ]),
);
const plannerTraits = new Map<string, PlannerTrait>(
  [...traitById.values()].map((t) => [t.id, { ...t, name: t.name.en }]),
);

/** Traits actifs d'un plateau, du plus haut palier au plus bas ; les traits propres à un champion n'y sont pas. */
export function activeTraits(units: { id: string; star: number }[], locale: string): ActiveTrait[] {
  const board = units.map((u): BoardUnit => ({ id: u.id, stars: Math.min(Math.max(u.star, 1), 3) as 1 | 2 | 3 }));
  return computeTraits(board, plannerChampions, plannerTraits)
    .filter((s) => s.active >= 0 && !s.trait.unique)
    .map((s) => ({ trait: traitView(s.trait.id, locale), count: s.count, style: s.style }));
}

/** Part des plateaux pleins où un porteur a l'objet, en dessous de laquelle on ne le montre pas. */
const HELD = 0.03;
/** Unités de la compo : présentes dans au moins ce tiers des plateaux. */
const CORE = 0.3;

export function compSheet(comp: Comp, locale: string): CompSheet {
  const names = compNames(comp, locale);
  const holding = new Map(comp.carriers.map((c) => [c.id, c]));
  const itemsPerUnit = new Map(comp.units.map((u) => [u.id, u.items]));
  const main = mainBoard(comp);

  const boards = comp.boards.map((board): BoardView => {
    const seats = layoutBoard(
      board.units.map((u) => ({
        id: u.id,
        role: championById.get(u.id)?.role ?? null,
        range: championById.get(u.id)?.range ?? 1,
        items: itemsPerUnit.get(u.id) ?? 0,
        main: holding.get(u.id)?.role ?? null,
      })),
    );
    return {
      level: board.level,
      n: board.n,
      avg: board.avg,
      units: board.units.map((u, i) => ({
        unit: unitView(u.id, locale),
        stars: u.star,
        items: (holding.get(u.id)?.builds[0]?.items ?? []).map((id) => itemView(id, locale)),
        row: seats[i].row,
        col: seats[i].col,
      })),
      traits: activeTraits(board.units, locale),
    };
  });

  const carriers = comp.carriers.map(
    (carrier): CarrierView => ({
      unit: unitView(carrier.id, locale),
      role: carrier.role,
      builds: carrier.builds
        .slice(0, 3)
        .map((b) => ({ items: b.items.map((id) => itemView(id, locale)), n: b.n, avg: b.avg, rate: b.rate })),
      items: carrier.items
        .filter((i) => i.rate >= HELD)
        .slice(0, 8)
        .map((i) => ({ item: itemView(i.id, locale), n: i.n, avg: i.avg, rate: i.rate, delta: i.delta, sure: isSure(i.delta, i.n) })),
    }),
  );

  const plan = levelPlan(comp);
  const carry = championById.get(comp.carry)!;
  const cost = Math.min(carry.cost, 5);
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

  const touched = new Set([
    ...comp.units.filter((u) => u.freq >= CORE).map((u) => u.id),
    ...comp.traits.filter((t) => t.freq >= CORE).map((t) => t.id),
    ...comp.carriers.flatMap((c) => c.items.filter((i) => i.rate >= 0.25).map((i) => i.id)),
  ]);

  return {
    names,
    style: styleKey(comp),
    arts: arts.map(artView),
    boards,
    mainBoard: comp.boards.indexOf(main),
    carriers,
    components: [...comp.components]
      .sort((a, b) => b.perBoard - a.perBoard)
      .filter((c) => c.perBoard >= 0.3)
      .map((c) => ({ item: itemView(c.id, locale), perBoard: c.perBoard })),
    plan,
    odds: { cost: carry.cost, at: Object.fromEntries(plan.steps.map((s) => [s.level, oddsAt(s.level)[cost - 1] / 100])) },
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
    changes: [...touched].flatMap((id): ChangeView[] => {
      const change = changeById.get(id);
      if (!change) return [];
      const values = changeValues(change, locale);
      const added = change.direction === 'added';
      if (!values.length && !added) return [];
      const kind = change.kind === 'champion' ? 'unit' : change.kind;
      const icon = championById.get(id)?.icon ?? itemById.get(id)?.icon ?? traitById.get(id)?.icon ?? '';
      return [{ ref: `${kind}:${id}`, name: tr(change.name, locale), icon, direction: change.direction, values, added }];
    }),
  };
}
