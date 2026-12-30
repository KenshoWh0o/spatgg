/**
 * Empreinte de jeu : six axes qui décrivent un joueur, et sa place parmi d'autres joueurs du même échantillon.
 *
 * Peu de parties disent peu de choses : chaque mesure est ramenée vers la moyenne des joueurs, d'autant plus fort
 * qu'elle repose sur peu de parties. La force de ce rappel (`k`, en parties) n'est pas choisie à la main : elle vient
 * de la fidélité de l'axe, mesurée en coupant les parties de chaque joueur en deux moitiés.
 *
 * Le graphe du cahier des charges avait un axe « Agressivité » (dégâts aux joueurs). Riot renvoie toujours 0 pour ces
 * dégâts : l'axe « Objets » prend sa place.
 */

import { baseItem } from './board';
import type { Board, Comp } from './types';

/** Une partie, réduite à ce que les axes regardent. */
export type PlayedGame = {
  place: number;
  level: number;
  /** Compo reconnue, null si le plateau ne ressemble à aucune. */
  comp: string | null;
  /** Unités 3 étoiles. */
  threeStars: number;
  /** Unités à 5 PO et plus. */
  highCost: number;
  /** Objets posés sur les porteurs de la compo… */
  carried: number;
  /** … et combien font partie des combinaisons que la compo joue vraiment. */
  fitting: number;
};

export const AXES = ['steady', 'closing', 'late', 'items', 'variety', 'reroll'] as const;
export type Axis = (typeof AXES)[number];
/** Valeur brute d'un axe et nombre de parties derrière. */
export type Measure = { value: number; n: number };
export type Footprint = Record<Axis, Measure | null>;

export type AxisReference = {
  mean: number;
  /** Parties « moyennes » ajoutées à chaque joueur avant de le comparer. */
  k: number;
  /** Valeurs aux centiles 0 à 100 des joueurs de référence. */
  steps: number[];
};
export type FootprintReference = { players: number; minGames: number; maxGames: number; axes: Record<Axis, AxisReference> };

/** Objets des combinaisons que la compo joue sur ce porteur. */
export const playedItems = (comp: Comp, unit: string): Set<string> | null => {
  const carrier = comp.carriers.find((c) => c.id === unit);
  return carrier ? new Set(carrier.builds.flatMap((b) => b.items)) : null;
};

/** Un plateau final → ce que les axes regardent. `comp` : la compo reconnue, avec ses porteurs. */
export function playedGame(board: Board, comp: Comp | null): PlayedGame {
  let carried = 0;
  let fitting = 0;
  for (const unit of comp ? board.units : []) {
    const wanted = playedItems(comp!, unit.id);
    if (!wanted) continue;
    carried += unit.items.length;
    fitting += unit.items.filter((item) => wanted.has(baseItem(item))).length;
  }
  return {
    place: board.placement,
    level: board.level,
    comp: comp?.id ?? null,
    threeStars: board.units.filter((u) => u.star >= 3).length,
    highCost: board.units.filter((u) => u.cost >= 5).length,
    carried,
    fitting,
  };
}

/** Le fichier du site : la référence, et d'où elle vient. */
export type FootprintFile = FootprintReference & { from: string; to: string; region: string; rank: string };

const mean = (list: number[]): Measure | null =>
  list.length ? { value: list.reduce((a, b) => a + b, 0) / list.length, n: list.length } : null;

export function measure(games: PlayedGame[]): Footprint {
  const top4 = games.filter((g) => g.place <= 4);
  const dressed = games.filter((g) => g.carried > 0);
  const counts = new Map<string, number>();
  for (const g of games) if (g.comp) counts.set(g.comp, (counts.get(g.comp) ?? 0) + 1);
  const twice = [...counts.values()].reduce((sum, c) => sum + c * (c - 1), 0);
  const n = games.length;
  return {
    steady: mean(games.map((g) => (g.place <= 4 ? 1 : 0))),
    closing: mean(top4.map((g) => (g.place === 1 ? 1 : 0))),
    late: mean(games.map((g) => g.level + g.highCost / 2)),
    items: mean(dressed.map((g) => g.fitting / g.carried)),
    // Indice de Simpson sans biais : chance que deux parties tirées au hasard soient deux compos différentes.
    variety: n >= 2 ? { value: 1 - twice / (n * (n - 1)), n } : null,
    reroll: mean(games.map((g) => g.threeStars)),
  };
}

const shrink = (m: Measure, ref: { mean: number; k: number }) => (m.value * m.n + ref.mean * ref.k) / (m.n + ref.k);

/** Part des joueurs de référence qui font moins (0 à 1). */
export function placeIn(ref: AxisReference, m: Measure): number {
  const value = shrink(m, ref);
  const last = ref.steps.length - 1;
  if (value <= ref.steps[0]) return 0;
  if (value >= ref.steps[last]) return 1;
  // Valeurs égales sur plusieurs centiles : on se place au milieu du palier.
  const low = ref.steps.filter((s) => s < value).length - 1;
  const high = last + 1 - ref.steps.filter((s) => s > value).length;
  if (high - low > 1) return (low + high) / 2 / last;
  return (low + (value - ref.steps[low]) / (ref.steps[high] - ref.steps[low])) / last;
}

/** Rappel vers la moyenne : au moins 2 parties, au plus 60. */
const K = { min: 2, max: 60 };

/** Fidélité d'un axe : les deux moitiés des parties d'un même joueur disent-elles la même chose ? */
function pull(halves: [Measure, Measure][]): number {
  const xs = halves.map(([a]) => a.value);
  const ys = halves.map(([, b]) => b.value);
  const [mx, my] = [mean(xs)?.value ?? 0, mean(ys)?.value ?? 0];
  let [xy, xx, yy] = [0, 0, 0];
  xs.forEach((x, i) => {
    xy += (x - mx) * (ys[i] - my);
    xx += (x - mx) ** 2;
    yy += (ys[i] - my) ** 2;
  });
  const r = xx > 0 && yy > 0 ? xy / Math.sqrt(xx * yy) : 0;
  const size = halves.length / halves.reduce((sum, [a, b]) => sum + (1 / a.n + 1 / b.n) / 2, 0);
  const k = r > 0 ? (size * (1 - r)) / r : K.max;
  return Math.min(Math.max(k, K.min), K.max);
}

const round = (value: number) => Math.round(value * 1e4) / 1e4;

/** Référence anonyme : des centiles, jamais un joueur. `players` : les parties de chacun, de la plus récente à la plus ancienne. */
export function buildReference(players: PlayedGame[][], { minGames, maxGames }: { minGames: number; maxGames: number }): FootprintReference {
  const kept = players.filter((games) => games.length >= minGames).map((games) => games.slice(0, maxGames));
  const whole = kept.map(measure);
  const halves = kept.map((games) => [measure(games.filter((_, i) => i % 2 === 0)), measure(games.filter((_, i) => i % 2 === 1))] as const);
  const axes = Object.fromEntries(
    AXES.map((axis) => {
      const values = whole.flatMap((m) => (m[axis] ? [m[axis]] : []));
      const pairs = halves.flatMap(([a, b]): [Measure, Measure][] => (a[axis] && b[axis] ? [[a[axis], b[axis]]] : []));
      const ref = { mean: mean(values.map((m) => m.value))?.value ?? 0, k: pairs.length ? pull(pairs) : K.max };
      const sorted = values.map((m) => shrink(m, ref)).sort((a, b) => a - b);
      const steps = Array.from({ length: 101 }, (_, i) => round(sorted[Math.round((i / 100) * (sorted.length - 1))] ?? 0));
      return [axis, { mean: round(ref.mean), k: round(ref.k), steps }];
    }),
  ) as Record<Axis, AxisReference>;
  return { players: kept.length, minGames, maxGames, axes };
}
