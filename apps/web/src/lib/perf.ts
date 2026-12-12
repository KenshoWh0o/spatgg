/**
 * L'échelle de performance unique de la charte (or, violet, bleu, ardoise), du meilleur au plus faible.
 * Elle sert aux placements, aux notes de F à S++, aux tiers et aux places moyennes : une couleur garde
 * toujours le même sens. Chaque ton correspond à un token de couleur (voir perf.module.css).
 */
export type FillTone =
  | 'goldPale'
  | 'gold'
  | 'violetPale'
  | 'violet'
  | 'violetDeep'
  | 'blue'
  | 'sky'
  | 'slate1'
  | 'slate2'
  | 'slate3'
  | 'slate4'
  | 'slate5';

export type TextTone = 'gold' | 'violet' | 'blue' | 'faint';

export type Place = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const GRADES = ['F', 'D', 'C', 'B', 'A', 'A+', 'S', 'S+', 'S++'] as const;
export type Grade = (typeof GRADES)[number];
export const TIERS = ['S', 'A', 'B', 'C', 'D'] as const;
export type Tier = (typeof TIERS)[number];

const PLACE: Record<Place, FillTone> = {
  1: 'gold',
  2: 'violetPale',
  3: 'violet',
  4: 'blue',
  5: 'slate2',
  6: 'slate3',
  7: 'slate4',
  8: 'slate5',
};

const GRADE: Record<Grade, FillTone> = {
  'S++': 'goldPale',
  'S+': 'gold',
  S: 'gold',
  'A+': 'violet',
  A: 'violetDeep',
  B: 'sky',
  C: 'slate1',
  D: 'slate3',
  F: 'slate5',
};

/** Tiers de compo : S à C viennent de la charte ; D (cité par le cahier des charges) suit la note D. */
const TIER: Record<Tier, FillTone> = {
  S: 'gold',
  A: 'violet',
  B: 'blue',
  C: 'slate1',
  D: 'slate3',
};

export const placeTone = (place: Place): FillTone => PLACE[place];
export const gradeTone = (grade: Grade): FillTone => GRADE[grade];
export const tierTone = (tier: Tier): FillTone => TIER[tier];

/**
 * Couleur d'une place moyenne (4,5 = moyenne globale). Seuils repris des maquettes :
 * moins de 3,6 élite, moins de 4,0 très bon, moins de 4,4 correct, sinon faible.
 */
export function averageTone(average: number): TextTone {
  if (average < 3.6) return 'gold';
  if (average < 4.0) return 'violet';
  if (average < 4.4) return 'blue';
  return 'faint';
}
