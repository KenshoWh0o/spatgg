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
  for (const u of board.units) {
    if (u.completed < 2) continue;
    if (
      !best ||
      u.completed > best.completed ||
      (u.completed === best.completed &&
        (u.cost > best.cost || (u.cost === best.cost && (u.star > best.star || (u.star === best.star && u.id < best.id)))))
    ) {
      best = u;
    }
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

/** Style de jeu déduit : reroll si le carry coûte 3 PO ou moins et est 3 étoiles dans la moitié des cas. */
export function playStyleOf(carryCost: number, carryThreeStar: number, avgLevel: number): 'reroll' | 'level8' | 'level9' {
  if (carryCost <= 3 && carryThreeStar >= 0.5) return 'reroll';
  if (carryCost >= 5 || avgLevel >= 9) return 'level9';
  return 'level8';
}
