/**
 * Calculateur de reroll, sans interface.
 *
 * Modèle (le même que les calculateurs communautaires, refait ici) :
 * - chaque boutique a 5 cases ; chaque case tire d'abord un coût selon les probabilités du niveau,
 *   puis une copie au hasard parmi celles qui restent dans le stock de ce coût ;
 * - la probabilité qu'une case montre l'unité visée vaut donc : % du coût × copies restantes / stock restant ;
 * - chaque copie trouvée est achetée (jusqu'à l'objectif) et quitte le stock ;
 * - chaque boutique coûte 2 PO (relance), chaque copie achetée coûte son prix.
 * Limites : les cases d'une même boutique sont traitées comme des tirages indépendants, et seuls les champions
 * à débloquer que l'on vise sont comptés dans le stock (voir stockFor dans pool.ts).
 */

export const SHOP_SLOTS = 5;
export const REROLL_COST = 2;

export type RerollInput = {
  /** Probabilité (0 à 1) qu'une case tire le coût visé, au niveau choisi. */
  costOdds: number;
  /** Copies d'un champion de ce coût dans le stock commun. */
  copiesPerChampion: number;
  /** Nombre de champions différents de ce coût dans le stock. */
  championsInPool: number;
  /** Copies déjà à toi (sur le banc ou le plateau). */
  owned: number;
  /** Copies chez les autres joueurs. */
  takenByOthers: number;
  /** Autres champions du même coût sortis du stock (chez toi ou chez les autres). */
  otherSameCostTaken: number;
  /** Copies au total pour l'objectif : 3 pour 2 étoiles, 9 pour 3 étoiles. */
  targetCopies: number;
};

export type RerollResult =
  | { status: 'done'; needed: 0 }
  | { status: 'impossible'; reason: 'level' | 'pool'; needed: number; remaining: number }
  | {
      status: 'ok';
      needed: number;
      remaining: number;
      poolLeft: number;
      /** Probabilité qu'une case montre l'unité, avant toute nouvelle copie. */
      perSlot: number;
      /** Probabilité de voir au moins une copie dans la prochaine boutique. */
      perShop: number;
      /** atLeast[k - 1][s] : probabilité d'avoir trouvé au moins k copies après s boutiques. */
      atLeast: number[][];
      /** Nombre moyen de boutiques pour trouver toutes les copies nécessaires. */
      expectedShops: number;
      /** Faux si la moyenne a été coupée (chances si faibles qu'il faudrait des milliers de boutiques). */
      expectedExact: boolean;
    };

/** Calcule, boutique par boutique, la probabilité d'avoir trouvé 1, 2… copies. */
export function computeReroll(input: RerollInput, maxShops = 120): RerollResult {
  const needed = Math.max(0, input.targetCopies - input.owned);
  if (needed === 0) return { status: 'done', needed: 0 };
  const pool = input.copiesPerChampion * input.championsInPool;
  const remaining = Math.max(0, input.copiesPerChampion - input.owned - input.takenByOthers);
  const poolLeft = Math.max(remaining, pool - input.owned - input.takenByOthers - input.otherSameCostTaken);
  if (input.costOdds <= 0) return { status: 'impossible', reason: 'level', needed, remaining };
  if (remaining < needed) return { status: 'impossible', reason: 'pool', needed, remaining };

  // p[f] : probabilité qu'une case montre l'unité quand f copies ont déjà été trouvées.
  const p = Array.from({ length: needed }, (_, f) =>
    poolLeft - f > 0 ? (input.costOdds * (remaining - f)) / (poolLeft - f) : 0,
  );
  let dist = Array.from({ length: needed + 1 }, (_, f) => (f === 0 ? 1 : 0));
  const atLeast = Array.from({ length: needed }, () => [0]);
  let expectedShops = 0;
  // On continue au-delà de maxShops seulement pour la moyenne, jusqu'à ce qu'il ne reste presque rien.
  for (let s = 1; s <= 5000; s++) {
    expectedShops += 1 - dist[needed];
    for (let slot = 0; slot < SHOP_SLOTS; slot++) {
      const next = dist.slice();
      for (let f = 0; f < needed; f++) {
        const moved = dist[f] * p[f];
        next[f] -= moved;
        next[f + 1] += moved;
      }
      dist = next;
    }
    if (s <= maxShops) {
      let tail = 0;
      for (let k = needed; k >= 1; k--) {
        tail += dist[k];
        atLeast[k - 1].push(Math.min(1, tail));
      }
    }
    if (s >= maxShops && 1 - dist[needed] < 1e-7) break;
  }
  const expectedExact = 1 - dist[needed] < 1e-4;
  return {
    status: 'ok',
    needed,
    remaining,
    poolLeft,
    perSlot: p[0],
    perShop: 1 - (1 - p[0]) ** SHOP_SLOTS,
    atLeast,
    expectedShops,
    expectedExact,
  };
}

/** Boutiques possibles avec `gold` PO en gardant de quoi acheter `copies` copies à `cost` PO. */
export function shopsFor(gold: number, cost: number, copies: number): number {
  return Math.max(0, Math.floor((gold - cost * copies) / REROLL_COST));
}

/** Probabilité d'avoir au moins `k` copies en dépensant au plus `gold` PO (relances et achats). */
export function chanceWithGold(result: RerollResult, k: number, gold: number, cost: number): number {
  if (result.status === 'done') return 1;
  if (result.status !== 'ok' || k < 1) return 0;
  const row = result.atLeast[Math.min(k, result.needed) - 1];
  const shops = shopsFor(gold, cost, k);
  return row[Math.min(shops, row.length - 1)];
}

/** Plus petit budget (relances et achats) qui donne au moins `chance` d'avoir `k` copies ; null s'il dépasse ce qu'on a calculé. */
export function goldFor(result: RerollResult, k: number, chance: number, cost: number): number | null {
  if (result.status === 'done') return 0;
  if (result.status !== 'ok') return null;
  const shops = result.atLeast[Math.min(k, result.needed) - 1].findIndex((p) => p >= chance);
  return shops < 0 ? null : shops * REROLL_COST + k * cost;
}

/** PO dépensées en moyenne pour trouver toutes les copies : relances et achats. */
export function expectedGold(result: RerollResult, cost: number): number {
  if (result.status !== 'ok') return 0;
  return result.expectedShops * REROLL_COST + result.needed * cost;
}
