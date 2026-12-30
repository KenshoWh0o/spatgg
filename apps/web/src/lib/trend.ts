import type { Previous } from '@spatgg/stats';

export type Trend = { way: 'up' | 'down' | 'steady'; delta: number };

/** Écart-type d'une place quand les huit sont équiprobables (√5,25) : proche de ce qu'on mesure sur les compos. */
const SPREAD = 2.29;
/** En dessous, trop peu de plateaux pour conclure ou pour comparer deux patchs. */
const ENOUGH = 40;

/**
 * Vrai si un écart mesuré sur `n` plateaux dépasse la marge d'erreur à 95 %, avec un minimum de plateaux : le site
 * compare des milliers de couples, et sur quelques parties un grand écart est souvent un hasard.
 */
export const isSure = (delta: number, n: number) => n >= ENOUGH && Math.abs(delta) > (1.96 * SPREAD) / Math.sqrt(n);

/**
 * Évolution de la place moyenne depuis le patch précédent. « up » : la compo finit mieux (moyenne plus basse).
 * Un écart plus petit que la marge d'erreur à 95 % des deux échantillons réunis compte comme stable.
 */
export function trendOf({ n, avg, previous }: { n: number; avg: number; previous: Previous | null }): Trend | null {
  if (!previous || previous.n < ENOUGH) return null;
  const delta = Math.round((avg - previous.avg) * 1000) / 1000;
  const margin = 1.96 * SPREAD * Math.sqrt(1 / n + 1 / previous.n);
  return { way: Math.abs(delta) < margin ? 'steady' : delta < 0 ? 'up' : 'down', delta };
}
