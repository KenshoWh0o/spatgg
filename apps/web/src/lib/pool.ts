/** Réserve commune de champions et chances en boutique, prêtes pour le calcul de reroll. */
import { championById, game } from './game';
import { computeReroll, expectedGold, type RerollInput } from './reroll';

const COSTS = [1, 2, 3, 4, 5] as const;
const unlockable = new Set(game.unlocks.map((u) => u.champion));

/** Champions de chaque coût présents dès le début (ceux à débloquer n'y sont pas). */
export const championsInPool: Record<number, number> = Object.fromEntries(
  COSTS.map((cost) => [cost, game.champions.filter((c) => c.cost === cost && !unlockable.has(c.id)).length]),
);

export const oddsAt = (level: number): number[] =>
  [...(game.shop.levels.find((l) => l.level === level)?.odds ?? [0, 0, 0, 0, 0])];

export type RerollCost = {
  unit: string;
  level: number;
  /** Exemplaires déjà en main, et objectif (3 : 2 étoiles, 9 : 3 étoiles). */
  owned: number;
  target: number;
  /** Chance (0 à 1) qu'une case de boutique montre une unité de ce coût. */
  odds: number;
  /** PO à dépenser en moyenne, achats compris : seul sur l'unité, puis quand un autre joueur en garde `taken`. */
  alone: number;
  shared: number;
  taken: number;
};

/** Coût moyen d'une unité à monter ; null si elle n'apparaît pas à ce niveau ou s'il n'y a pas assez d'exemplaires. */
export function rerollCost(
  unit: string,
  level: number,
  { owned, target, taken }: { owned: number; target: number; taken: number },
): RerollCost | null {
  const cost = championById.get(unit)?.cost ?? 0;
  const odds = (oddsAt(level)[Math.min(cost, 5) - 1] ?? 0) / 100;
  const base: RerollInput = {
    costOdds: odds,
    copiesPerChampion: game.shop.copiesPerChampion[cost] ?? 9,
    championsInPool: championsInPool[Math.min(cost, 5)] ?? 1,
    owned,
    takenByOthers: 0,
    otherSameCostTaken: 0,
    targetCopies: target,
  };
  const alone = computeReroll(base);
  const shared = computeReroll({ ...base, takenByOthers: taken });
  if (alone.status !== 'ok' || shared.status !== 'ok') return null;
  const gold = (result: typeof alone) => Math.round(expectedGold(result, cost));
  return { unit, level, owned, target, odds, alone: gold(alone), shared: gold(shared), taken };
}
