/** Style de jeu : il se lit sur les carrys visés, pas sur le niveau final (dossier d'expertise, 9.8). */
import type { PlayStyle } from './types';

/** Ce que le style de jeu doit savoir d'une unité. */
export type CarryInfo = { cost: number; threeStar: number; unlockLevel: number };

/** Unité visée en 3 étoiles : coût de 3 PO ou moins, 3 étoiles dans au moins la moitié des parties où elle est jouée. */
export const isReroll = (c: CarryInfo) => c.cost <= 3 && c.threeStar >= 0.5;

/**
 * Niveau de reroll : coût + 4, soit 5 pour 1 PO, 6 pour 2 PO, 7 pour 3 PO (Dignitas ; Kakao GG pour le set 19).
 * Contesté pour 1 PO : BunnyMuffins et TFTComps conseillent de rester niveau 4 (dossier d'expertise, 9.1).
 */
export const rerollLevel = (cost: number) => cost + 4;

/**
 * Le carry principal décide :
 * - visé en 3 étoiles à 3 PO ou moins : reroll à son niveau de reroll ;
 * - sinon on monte : niveau 8 pour un carry à 4 PO ou moins, 9 au-delà (« fast 8 », « fast 9 ») ;
 *   si d'autres porteurs d'objets bon marché sont visés en 3 étoiles, c'est un hybride (reroll puis montée).
 * Le niveau exigé par le déblocage du carry sert de plancher (Smeech 9, Sona 10). Les autres porteurs d'objets ne
 * relèvent pas le niveau : ce sont souvent des tanks. Aucun reroll de 4 PO : aucune source lue ne le décrit.
 */
export function playStyleOf(
  main: CarryInfo | null,
  others: CarryInfo[] = [],
): { style: PlayStyle; level: number; rerollLevel: number | null } {
  if (!main) return { style: 'level', level: 8, rerollLevel: null };
  if (isReroll(main)) return { style: 'reroll', level: Math.max(rerollLevel(main.cost), main.unlockLevel), rerollLevel: null };
  const level = Math.max(main.cost <= 4 ? 8 : 9, main.unlockLevel);
  const cheap = others.filter(isReroll);
  if (cheap.length) return { style: 'hybrid', level, rerollLevel: Math.max(...cheap.map((c) => rerollLevel(c.cost))) };
  return { style: 'level', level, rerollLevel: null };
}
