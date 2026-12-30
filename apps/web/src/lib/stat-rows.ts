/**
 * Lignes des tableaux de statistiques : ce que le serveur envoie, et ce que le navigateur en fait (trier, choisir).
 * Les lignes elles-mêmes sont construites par stat-tables.ts, qui lit toutes les données et reste côté serveur.
 */
import type { Item } from '@spatgg/game-data';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { ArtView } from '@/components/stage/StageArt';
import { isSure, type Trend } from './trend';

/** Moyenne d'un sous-ensemble, et sa part de l'ensemble. */
export type Part = { n: number; avg: number; share: number };
export type Result = { n: number; avg: number; top4: number; win: number; places: number[]; trend: Trend['way'] | null };

export type UnitRow = UnitView &
  Result & {
    href: string;
    traits: string;
    keys: string;
    /** Part des plateaux où il est. */
    pick: number;
    /** Écart avec la moyenne des champions du même coût : une unité chère finit toujours mieux, seul l'écart compare. */
    vsCost: number;
    /** L'écart dépasse la marge d'erreur. */
    sure: boolean;
    /** Une, deux et trois étoiles. */
    stars: [Part | null, Part | null, Part | null];
    /** Avec trois objets : ce qu'il vaut comme porteur. */
    full: Part | null;
    /** Son illustration, s'il a porté assez souvent pour monter sur le podium. */
    art: ArtView | null;
  };

export type ItemRow = ItemView &
  Result & {
    href: string;
    kind: Item['kind'];
    recipe: ItemView[];
    keys: string;
    /** Exemplaires par partie, tous joueurs réunis. */
    perGame: number;
    /** Ce que la place du porteur change avec cet objet, à nombre d'objets égal. Négatif : mieux. */
    delta: number | null;
    sure: boolean;
    holders: { unit: UnitView; n: number; delta: number }[];
  };

export type TraitStep = {
  /** Unités qu'il faut pour atteindre le palier. */
  min: number;
  style: number;
  n: number;
  /** null : personne n'a fini à ce palier dans nos parties. */
  avg: number | null;
  top4: number;
  win: number;
  places: number[];
  /** Part des plateaux où ce trait est actif. */
  share: number;
};

export type TraitRow = {
  id: string;
  name: string;
  icon: string;
  href: string;
  unique: boolean;
  keys: string;
  /** Part des plateaux où il est actif. */
  pick: number;
  steps: TraitStep[];
  units: UnitView[];
  emblem: ItemView | null;
};

/** Plateaux qu'il faut à un palier pour être le meilleur : une poignée de victoires ne fait pas une preuve. */
const PROVEN = 100;
/** Le palier qui finit le mieux, parmi ceux qu'on a assez vus ; à défaut, le plus joué. */
export function bestStep(steps: TraitStep[]): TraitStep | null {
  const reached = steps.filter((s) => s.avg !== null);
  const proven = reached.filter((s) => s.n >= PROVEN);
  if (proven.length) return proven.reduce((best, s) => (s.avg! < best.avg! ? s : best));
  return reached.length ? reached.reduce((best, s) => (s.n > best.n ? s : best)) : null;
}

/** Vrai si finir à ce palier est nettement pire que finir au précédent. */
export function isTrap(steps: TraitStep[], index: number): boolean {
  const [before, step] = [steps[index - 1], steps[index]];
  if (!before || before.avg === null || step.avg === null) return false;
  const gap = step.avg - before.avg;
  return gap > 0 && isSure(gap, Math.min(step.n, before.n) / 2);
}

/**
 * Les meilleurs porteurs, avec trois objets : cinq d'un même coût, ou le meilleur de chaque coût (`cost` à null), du
 * moins cher au plus cher. Comparer tous les coûts ensemble ne ferait que classer les prix.
 */
export function bestCarriers(rows: UnitRow[], cost: number | null): UnitRow[] {
  const carriers = sortRows(rows.filter((r) => r.art), (r) => r.full!.avg, 'up');
  if (cost !== null) return carriers.filter((r) => r.cost === cost).slice(0, 5);
  const costs = [...new Set(carriers.map((r) => r.cost))].sort((a, b) => a - b);
  return costs.map((c) => carriers.find((r) => r.cost === c)!);
}

export type Way = 'up' | 'down';

/** Trie sans modifier la liste. « up » : du plus petit au plus grand. Une valeur inconnue va toujours à la fin. */
export function sortRows<Row>(rows: Row[], value: (row: Row) => number | string | null, way: Way): Row[] {
  const sign = way === 'up' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return sign * (typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y)) : x - y);
  });
}
