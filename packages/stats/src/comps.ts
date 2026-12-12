/**
 * Détection des compos : regrouper les plateaux finaux qui se ressemblent.
 *
 * Méthode (volontairement simple et explicable) :
 * 1. Carry d'un plateau : l'unité qui porte le plus d'objets complets (au moins 2). Égalité : la plus
 *    chère, puis la plus étoilée, puis l'identifiant. Sans unité à 2 objets complets : pas de carry.
 * 2. Trait principal : le trait actif non unique au style le plus haut ; égalité : le plus d'unités.
 * 3. Signature = carry + trait principal. Les plateaux de même signature forment un groupe.
 * 4. Un groupe trop petit rejoint le groupe le plus grand qui a le même carry ; s'il n'y en a pas,
 *    ses plateaux ne sont pas classés en compo (ils comptent quand même dans les autres stats).
 */
import type { Board, BoardUnit } from './types';

const STYLE_RANK: Record<number, number> = { 1: 1, 2: 2, 4: 3, 5: 4, 3: 0 };

export function carryOf(board: Board): BoardUnit | null {
  let best: BoardUnit | null = null;
  // Rang : objets offensifs, puis objets complets, puis coût, étoiles, identifiant (un tank à 3 objets défensifs
  // ne passe pas devant le carry à 2 objets offensifs).
  const rank = (u: BoardUnit) => [u.offensive, u.completed, u.cost, u.star];
  for (const u of board.units) {
    if (u.completed < 2) continue;
    if (!best) {
      best = u;
      continue;
    }
    const a = rank(u);
    const b = rank(best);
    const i = a.findIndex((x, k) => x !== b[k]);
    if ((i >= 0 && a[i] > b[i]) || (i < 0 && u.id < best.id)) best = u;
  }
  return best;
}

export function mainTraitOf(board: Board): string | null {
  let best: Board['traits'][number] | null = null;
  for (const t of board.traits) {
    if (t.unique) continue;
    const r = STYLE_RANK[t.style] ?? 0;
    const b = best ? (STYLE_RANK[best.style] ?? 0) : -1;
    if (r > b || (r === b && best && (t.units > best.units || (t.units === best.units && t.id < best.id)))) best = t;
  }
  return best?.id ?? null;
}

export const signatureOf = (carry: string | null, trait: string | null): string => `${carry ?? '-'}|${trait ?? '-'}`;

/** Associe chaque plateau à une compo (ou null), selon la méthode décrite en tête du fichier. */
export function clusterBoards(boards: Board[], minBoards: number): (string | null)[] {
  const sig = boards.map((b) => {
    const carry = carryOf(b);
    return carry ? signatureOf(carry.id, mainTraitOf(b)) : null;
  });
  const size = new Map<string, number>();
  for (const s of sig) if (s) size.set(s, (size.get(s) ?? 0) + 1);
  // Pour chaque carry, sa plus grande signature assez grande.
  const bestForCarry = new Map<string, string>();
  for (const [s, n] of size) {
    if (n < minBoards) continue;
    const carry = s.split('|')[0];
    const current = bestForCarry.get(carry);
    if (!current || n > size.get(current)! || (n === size.get(current)! && s < current)) bestForCarry.set(carry, s);
  }
  return sig.map((s) => {
    if (!s) return null;
    if (size.get(s)! >= minBoards) return s;
    return bestForCarry.get(s.split('|')[0]) ?? null;
  });
}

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
 * Style de jeu d'une compo (dossier d'expertise, 9.8). Le carry principal décide :
 * - visé en 3 étoiles à 3 PO ou moins : reroll à son niveau de reroll ;
 * - sinon on monte : niveau 8 pour un carry à 4 PO ou moins, 9 au-delà (« fast 8 », « fast 9 ») ;
 *   si d'autres porteurs d'objets bon marché sont visés en 3 étoiles, c'est un hybride (reroll puis montée).
 * Le niveau exigé par le déblocage du carry sert de plancher (Smeech 9, Sona 10). Les autres porteurs d'objets ne
 * relèvent pas le niveau : ce sont souvent des tanks. Aucun reroll de 4 PO : aucune source lue ne le décrit.
 */
export function playStyleOf(
  main: CarryInfo | null,
  others: CarryInfo[] = [],
): { style: 'reroll' | 'level' | 'hybrid'; level: number; rerollLevel: number | null } {
  if (!main) return { style: 'level', level: 8, rerollLevel: null };
  if (isReroll(main)) return { style: 'reroll', level: Math.max(rerollLevel(main.cost), main.unlockLevel), rerollLevel: null };
  const level = Math.max(main.cost <= 4 ? 8 : 9, main.unlockLevel);
  const cheap = others.filter(isReroll);
  if (cheap.length) return { style: 'hybrid', level, rerollLevel: Math.max(...cheap.map((c) => rerollLevel(c.cost))) };
  return { style: 'level', level, rerollLevel: null };
}
