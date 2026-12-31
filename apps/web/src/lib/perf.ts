/**
 * L'échelle de performance du site. Une place se lit comme les joueurs la lisent : victoire, top 4, défaite. Une place
 * moyenne donne un tier de S à D. Toujours doublée d'un chiffre ou d'une lettre.
 */
import type { Tier } from '@spatgg/stats';

export type Tone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type PlaceTone = 'first' | 'top' | 'low';
export type { Tier };

export const placeTone = (place: number): PlaceTone => (place <= 1 ? 'first' : place <= 4 ? 'top' : 'low');

/** Place moyenne la plus haute de chaque tier (TIER_LIMITS de packages/stats). Au-delà, c'est un D. */
export const TIER_LIMIT = { S: 4.3, A: 4.4, B: 4.6, C: 4.9 } as const;

export function averageTier(average: number): Tier {
  return (['S', 'A', 'B', 'C'] as const).find((tier) => average <= TIER_LIMIT[tier]) ?? 'D';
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
