import type { Agg } from './types';

/** Compteur de places : on ajoute des plateaux, puis on lit la moyenne, le top 4 et les victoires. */
export class Acc {
  n = 0;
  sum = 0;
  top4 = 0;
  win = 0;
  add(placement: number): void {
    this.n++;
    this.sum += placement;
    if (placement <= 4) this.top4++;
    if (placement === 1) this.win++;
  }
  /** `total` : nombre de plateaux de l'échantillon, pour la fréquence. */
  result(total: number): Agg {
    const n = this.n;
    return {
      n,
      avg: n ? round(this.sum / n, 3) : 0,
      top4: n ? round(this.top4 / n, 4) : 0,
      win: n ? round(this.win / n, 4) : 0,
      pick: total ? round(n / total, 5) : 0,
    };
  }
}

/** Table de compteurs indexés par une clé. */
export class AccMap<K> {
  readonly map = new Map<K, Acc>();
  add(key: K, placement: number): void {
    let acc = this.map.get(key);
    if (!acc) this.map.set(key, (acc = new Acc()));
    acc.add(placement);
  }
  get(key: K): Acc | undefined {
    return this.map.get(key);
  }
  entries(): [K, Acc][] {
    return [...this.map.entries()];
  }
}

export const round = (x: number, digits: number): number => {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
};

/**
 * Marge d'erreur à 95 % d'une place moyenne : demi-largeur de l'intervalle de confiance, 1,96 × écart-type ÷ √n
 * (approximation normale, écart-type de l'échantillon). `placements` : nombre de plateaux à la 1re, 2e … 8e place.
 * Elle suppose des plateaux indépendants, ce qui n'est qu'approché : un même joueur peut compter plusieurs parties.
 * null sous 2 plateaux (pas d'écart-type).
 */
export function margin95(placements: number[]): number | null {
  const n = placements.reduce((sum, count) => sum + count, 0);
  if (n < 2) return null;
  const mean = placements.reduce((sum, count, i) => sum + count * (i + 1), 0) / n;
  const variance = placements.reduce((sum, count, i) => sum + count * (i + 1 - mean) ** 2, 0) / (n - 1);
  return round(1.96 * Math.sqrt(variance / n), 3);
}

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';

/**
 * Part des compos dans chaque tier, de la meilleure à la plus faible (le reste va en D).
 * Les tiers sont relatifs, comme dans toute tier list : S réunit une poignée de compos, pas le quart de la liste.
 * Appliquées aux compos qui ont un tier (62 sur 116 dans l'échantillon du 12 décembre 2026) : 4 en S, 7 en A,
 * 14 en B, 15 en C, 22 en D.
 */
export const TIER_SHARE: [Tier, number][] = [
  ['S', 0.06],
  ['A', 0.12],
  ['B', 0.22],
  ['C', 0.25],
];

/**
 * Tier de chaque compo d'une liste déjà triée de la meilleure place moyenne à la moins bonne : la place moyenne
 * affichée, pour que l'ordre de la liste et les tiers suivent les chiffres que le joueur lit. L'incertitude n'est
 * pas cachée dans un score corrigé : chaque compo affiche sa marge d'erreur (margin95).
 * Garde-fou : une compo dont la place moyenne ne bat pas la moyenne (4,5) ne peut pas être S, A ou B.
 */
export function tiersByRank(averages: number[]): Tier[] {
  const count = averages.length;
  const bounds: [Tier, number][] = [];
  let acc = 0;
  for (const [tier, share] of TIER_SHARE) {
    acc += share;
    bounds.push([tier, Math.round(count * acc)]);
  }
  return averages.map((average, i) => {
    const byRank = bounds.find(([, end]) => i < end)?.[0] ?? 'D';
    if (average >= 4.5 && (byRank === 'S' || byRank === 'A' || byRank === 'B')) return 'C';
    return byRank;
  });
}
