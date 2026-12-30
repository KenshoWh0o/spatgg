import type { Agg, Mean, Spread, Tier } from './types';

export const round = (x: number, digits: number): number => {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
};

/** Compteur de places : on ajoute des plateaux, puis on lit la moyenne, le top 4, les victoires et la répartition. */
export class Acc {
  readonly places = Array<number>(8).fill(0);
  n = 0;
  sum = 0;
  add(placement: number): void {
    this.n++;
    this.sum += placement;
    this.places[placement - 1]++;
  }
  mean(): Mean {
    return { n: this.n, avg: this.n ? round(this.sum / this.n, 3) : 0 };
  }
  /** `total` : nombre de plateaux de l'échantillon, pour la fréquence. */
  result(total: number): Agg {
    const { n, places } = this;
    const share = (count: number) => (n ? round(count / n, 4) : 0);
    return {
      ...this.mean(),
      top4: share(places[0] + places[1] + places[2] + places[3]),
      win: share(places[0]),
      pick: total ? round(n / total, 5) : 0,
    };
  }
  spread(total: number): Spread {
    return { ...this.result(total), places: [...this.places] };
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

/** Compteur simple. */
export class Tally<K> {
  readonly map = new Map<K, number>();
  add(key: K, by = 1): void {
    this.map.set(key, (this.map.get(key) ?? 0) + by);
  }
  get(key: K): number {
    return this.map.get(key) ?? 0;
  }
  /** Du plus fréquent au moins fréquent ; égalité : ordre des clés, pour un résultat stable. */
  sorted(): [K, number][] {
    return [...this.map.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  }
  top(): K | null {
    return this.sorted()[0]?.[0] ?? null;
  }
}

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

/** Parties « neutres » à 4,5 ajoutées à chaque moyenne avant de classer. */
export const PRUDENCE = 120;
/**
 * Place moyenne prudente : la vraie moyenne, tirée vers celle d'un lobby (4,5) quand il y a peu de parties. Elle sert
 * à classer ; le site affiche toujours la vraie moyenne et sa marge.
 */
export const prudentAverage = (avg: number, n: number): number => (avg * n + 4.5 * PRUDENCE) / (n + PRUDENCE);

/**
 * Tier d'une compo : places gagnées sur la moyenne d'un lobby. S gagne au moins 0,20 place, A 0,10 ; B est autour de
 * la moyenne ; C en perd jusqu'à 0,40 ; D davantage. Seuils fixes : un patch équilibré peut n'avoir aucun S.
 */
export const TIER_LIMITS: [Tier, number][] = [
  ['S', 4.3],
  ['A', 4.4],
  ['B', 4.6],
  ['C', 4.9],
];
export const tierOf = (average: number): Tier => TIER_LIMITS.find(([, limit]) => average <= limit)?.[0] ?? 'D';
