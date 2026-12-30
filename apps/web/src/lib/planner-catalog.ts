/** Du catalogue du jeu au planificateur : ses champions, ses traits, et le lien qui ouvre un plateau. Côté serveur. */
import type { Comp, LevelBoard } from '@spatgg/stats';
import { BOARD_COLS, layoutBoard } from './board-layout';
import { championById, otherNames, tr, type Champion, type Trait } from './game';
import { emptyBoard, MAX_ITEMS, placeTeam, writeBoard, type Board, type BoardUnit, type PlannerChampion, type PlannerTrait, type Stars } from './planner';

export const plannerChampion = (c: Champion, locale: string): PlannerChampion => ({
  id: c.id,
  name: tr(c.name, locale),
  cost: c.cost,
  traits: c.traits,
  forms: c.forms,
  icon: c.icon,
  code: c.plannerCode,
  role: c.role,
  range: c.range,
});

export const plannerTrait = (t: Trait, locale: string): PlannerTrait => ({
  id: t.id,
  name: tr(t.name, locale),
  ...(otherNames(t, locale).length && { alias: otherNames(t, locale).join(' ') }),
  icon: t.icon,
  tiers: t.tiers.map(({ minUnits, style }) => ({ minUnits, style })),
  countsStars: t.countsStars,
  variable: t.variable,
  unique: t.unique,
});

const boardUnit = ({ id, star, items }: { id: string; star: number; items: string[] }): BoardUnit => ({
  id,
  stars: Math.min(Math.max(star, 1), 3) as Stars,
  ...(items.length && { items: items.slice(0, MAX_ITEMS) }),
});

/** Lien qui ouvre ce plateau dans le planificateur. */
export const plannerHref = (board: Board): string => `/tools/planner?b=${writeBoard(board)}`;
/** Le même, pour un plateau de partie : Riot n'en donne pas les positions, on le place comme on le jouerait. */
export const boardHref = (units: { id: string; star: number; items: string[] }[]): string =>
  plannerHref(placeTeam(units.map(boardUnit), championById));

/** Plateau d'une compo à un niveau : placement proposé, étoiles habituelles, objets les plus joués de ses porteurs. */
export function compBoard(comp: Pick<Comp, 'units' | 'carriers'>, { units }: Pick<LevelBoard, 'units'>): Board {
  const carriers = new Map(comp.carriers.map((c) => [c.id, c]));
  const worn = new Map(comp.units.map((u) => [u.id, u.items]));
  const seats = layoutBoard(
    units.map(({ id }) => ({
      id,
      role: championById.get(id)?.role ?? null,
      range: championById.get(id)?.range ?? 1,
      items: worn.get(id) ?? 0,
      main: carriers.get(id)?.role ?? null,
    })),
  );
  const board = emptyBoard();
  seats.forEach(({ row, col }, i) => {
    board[row * BOARD_COLS + col] = boardUnit({ ...units[i], items: carriers.get(units[i].id)?.builds[0]?.items ?? [] });
  });
  return board;
}
