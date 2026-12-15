/**
 * Fiabilité d'un chiffre selon le nombre de plateaux derrière lui. Fichier sans données : il peut servir
 * aux composants du navigateur sans y embarquer les stats.
 */

/** À partir de 50 plateaux, un chiffre est jugé fiable ; en dessous, il est grisé. */
export const RELIABLE = 50;
/** De 15 à 49 plateaux : à confirmer. */
export const PLAUSIBLE = 15;

export type Reliability = 'high' | 'medium' | 'low';

export function reliability(n: number): Reliability {
  if (n >= RELIABLE) return 'high';
  if (n >= PLAUSIBLE) return 'medium';
  return 'low';
}
