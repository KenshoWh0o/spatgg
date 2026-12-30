import { parseRiotId, type RiotId } from './address';
import type { FoundPlayer } from './types';

/** Profil à ouvrir pour un texte validé : le Nom#TAG tapé, sinon le premier joueur proposé, sinon rien. */
export function chooseTarget(text: string, found: FoundPlayer[]): RiotId | null {
  if (!text.trim()) return null;
  const exact = parseRiotId(text);
  if (exact) return exact;
  return found.length ? { name: found[0].name, tag: found[0].tag } : null;
}
