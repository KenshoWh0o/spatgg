/**
 * L'échelle de performance unique du site : huit tons, du prisme (le meilleur) au plus effacé. Places, tiers et
 * notes la partagent, pour qu'une couleur garde toujours le même sens. Toujours doublée d'un chiffre ou d'une lettre.
 */
import type { Tier } from '@spatgg/stats';

export type Tone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type { Tier };

export const placeTone = (place: number): Tone => Math.min(Math.max(Math.round(place), 1), 8) as Tone;

const TIER: Record<Tier, Tone> = { S: 1, A: 2, B: 4, C: 5, D: 8 };
export const tierTone = (tier: Tier): Tone => TIER[tier];

/** Seuils du classement des compos (TIER_LIMITS de packages/stats), appliqués à toute place moyenne. */
export function averageTier(average: number): Tier {
  if (average <= 4.3) return 'S';
  if (average <= 4.4) return 'A';
  if (average <= 4.6) return 'B';
  if (average <= 4.9) return 'C';
  return 'D';
}

export const GRADES = ['F', 'D', 'C', 'B', 'A', 'A+', 'S', 'S+', 'S++'] as const;
export type Grade = (typeof GRADES)[number];

/** Part de joueurs battus à partir de laquelle on a la note. */
const GRADE_FLOOR: Record<Grade, number> = {
  F: 0,
  D: 0.1,
  C: 0.25,
  B: 0.45,
  A: 0.65,
  'A+': 0.78,
  S: 0.88,
  'S+': 0.95,
  'S++': 0.99,
};

/** Note d'un joueur sur un axe : `share` = part des joueurs de comparaison qui font moins bien (0 à 1). */
export function gradeOf(share: number): Grade {
  return [...GRADES].reverse().find((grade) => share >= GRADE_FLOOR[grade]) ?? 'F';
}

const GRADE: Record<Grade, Tone> = { 'S++': 1, 'S+': 1, S: 1, 'A+': 2, A: 2, B: 4, C: 5, D: 6, F: 8 };
export const gradeTone = (grade: Grade): Tone => GRADE[grade];
