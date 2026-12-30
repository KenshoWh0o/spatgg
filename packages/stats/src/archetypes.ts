/**
 * Compos : regrouper tous les plateaux finaux qui jouent la même chose, gagnés ou perdus.
 *
 * L'ancienne méthode nommait un plateau d'après ce qu'il était devenu (carry + trait) : une compo ratée changeait de
 * nom et sortait du calcul, ce qui donnait des moyennes de 2,2 au lieu de 4,2. Ici, un plateau rejoint la compo dont
 * il est le plus proche, même s'il lui manque des étoiles, des objets ou deux unités.
 *
 * 1. Plateau → vecteur : poids de chaque unité (voir unitWeight), longueur ramenée à 1. Deux plateaux se comparent
 *    par leur cosinus (1 = identiques, 0 = rien en commun).
 * 2. Graines : les plateaux les plus entourés, assez éloignés les uns des autres.
 * 3. Plusieurs tours : chaque plateau rejoint le centre le plus proche, chaque centre devient la moyenne des siens,
 *    deux centres devenus trop proches fusionnent.
 * 4. Un plateau trop loin de tout centre n'est pas classé.
 *
 * Réglages choisis sur 32 000 plateaux du 19.2 : 50 compos de 4,22 à 5,94, 0,5 % de plateaux non classés.
 */
import type { Board, BoardUnit } from './types';

export type ArchetypeParams = {
  /** Les graines se cherchent sur un plateau sur `step` (le calcul grandit avec le carré du nombre). */
  step: number;
  /** Deux plateaux sont voisins au-dessus de ce cosinus. */
  near: number;
  /** Une graine a au moins ce nombre de voisins. */
  minNeighbors: number;
  /** Deux graines restent sous ce cosinus. */
  seedGap: number;
  /** Deux centres au-dessus de ce cosinus fusionnent. */
  merge: number;
  rounds: number;
};
export const ARCHETYPE_PARAMS: ArchetypeParams = {
  step: 4,
  near: 0.75,
  minNeighbors: 25,
  seedGap: 0.72,
  merge: 0.8,
  rounds: 12,
};
/** Sous ce cosinus avec tous les centres, un plateau n'est pas classé. */
export const ASSIGN_FLOOR = 0.45;

/** Centre d'une compo : poids moyen de chaque unité, longueur 1. */
export type Archetype = Record<string, number>;

/**
 * Poids d'une unité : 1 pour sa présence, 1 par objet terminé, 1,5 si c'est un 3 étoiles qu'on relance (3 PO ou
 * moins). Les unités à 5 PO et plus pèsent peu : elles s'ajoutent à la fin de n'importe quelle compo.
 */
const unitWeight = (u: BoardUnit) =>
  u.cost >= 5 ? 0.4 + 0.3 * u.completed : 1 + u.completed + (u.star >= 3 && u.cost <= 3 ? 1.5 : 0);

export function boardVector(board: Board): Map<string, number> {
  const out = new Map<string, number>();
  for (const u of board.units) out.set(u.id, Math.max(out.get(u.id) ?? 0, unitWeight(u)));
  const length = Math.hypot(...out.values());
  if (length > 0) for (const [id, w] of out) out.set(id, w / length);
  return out;
}

/** Vecteur creux à indices numériques, pour les calculs de masse. */
type Sparse = { at: number[]; w: number[] };
const dot = (s: Sparse, dense: Float64Array) => {
  let sum = 0;
  for (let i = 0; i < s.at.length; i++) sum += s.w[i] * dense[s.at[i]];
  return sum;
};
const cosine = (a: Float64Array, b: Float64Array) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const unitLength = (v: Float64Array) => {
  const length = Math.hypot(...v);
  return length > 0 ? v.map((x) => x / length) : v;
};
const nearest = (s: Sparse, centers: Float64Array[]) => {
  let best = 0;
  let sim = -1;
  centers.forEach((c, k) => {
    const d = dot(s, c);
    if (d > sim) [best, sim] = [k, d];
  });
  return best;
};

/** Plateaux les plus entourés, éloignés les uns des autres, du plus entouré au moins entouré. */
function findSeeds(sample: Sparse[], size: number, p: ArchetypeParams): Float64Array[] {
  const dense = (s: Sparse) => {
    const v = new Float64Array(size);
    s.at.forEach((k, i) => (v[k] = s.w[i]));
    return v;
  };
  const neighbors = new Int32Array(sample.length);
  for (let i = 0; i < sample.length; i++) {
    const v = dense(sample[i]);
    neighbors[i]++;
    for (let j = i + 1; j < sample.length; j++) {
      if (dot(sample[j], v) > p.near) {
        neighbors[i]++;
        neighbors[j]++;
      }
    }
  }
  const order = [...sample.keys()].sort((a, b) => neighbors[b] - neighbors[a] || a - b);
  const seeds: Float64Array[] = [];
  for (const i of order) {
    if (neighbors[i] < p.minNeighbors) break;
    if (seeds.every((c) => dot(sample[i], c) < p.seedGap)) seeds.push(dense(sample[i]));
  }
  return seeds;
}

/** Centres des compos, de la plus jouée à la moins jouée. */
export function findArchetypes(boards: Board[], params: Partial<ArchetypeParams> = {}): Archetype[] {
  const p = { ...ARCHETYPE_PARAMS, ...params };
  const ids = [...new Set(boards.flatMap((b) => b.units.map((u) => u.id)))].sort();
  const index = new Map(ids.map((id, i) => [id, i]));
  const vectors = boards.map((b): Sparse => {
    const v = [...boardVector(b)];
    return { at: v.map(([id]) => index.get(id)!), w: v.map(([, w]) => w) };
  });
  let centers = findSeeds(vectors.filter((_, i) => i % p.step === 0), ids.length, p);
  let sizes: number[] = [];
  for (let round = 0; round < p.rounds && centers.length; round++) {
    const sums = centers.map(() => new Float64Array(ids.length));
    sizes = centers.map(() => 0);
    for (const v of vectors) {
      const k = nearest(v, centers);
      sizes[k]++;
      v.at.forEach((at, i) => (sums[k][at] += v.w[i]));
    }
    centers = centers.map((c, k) => (sizes[k] ? unitLength(sums[k]) : c));
    for (;;) {
      let pair: [number, number, number] | null = null;
      for (let i = 0; i < centers.length; i++) {
        for (let j = i + 1; j < centers.length; j++) {
          const sim = cosine(centers[i], centers[j]);
          if (sim >= p.merge && (!pair || sim > pair[2])) pair = [i, j, sim];
        }
      }
      if (!pair) break;
      const [i, j] = pair;
      const [ni, nj] = [sizes[i], sizes[j]];
      centers[i] = unitLength(centers[i].map((x, k) => x * (ni || 1) + centers[j][k] * nj));
      sizes[i] += nj;
      centers.splice(j, 1);
      sizes.splice(j, 1);
    }
  }
  return centers
    .map((c, k) => ({ c, n: sizes[k] }))
    .sort((a, b) => b.n - a.n)
    .map(({ c }) => Object.fromEntries(ids.flatMap((id, i) => (c[i] > 0 ? [[id, c[i]]] : []))));
}

/** Compo la plus proche d'un plateau (rang dans `archetypes`), ou null s'il ne ressemble à aucune. */
export function assignBoard(board: Board, archetypes: Archetype[], floor = ASSIGN_FLOOR): number | null {
  const v = [...boardVector(board)];
  let best: number | null = null;
  let sim = floor;
  archetypes.forEach((center, k) => {
    const d = v.reduce((sum, [id, w]) => sum + w * (center[id] ?? 0), 0);
    if (d > sim) [best, sim] = [k, d];
  });
  return best;
}
