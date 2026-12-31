import { parseRiotId, type RiotId } from './address';
import type { FoundPlayer } from './types';

/** Profil à ouvrir pour un texte validé : le Nom#TAG tapé, sinon le premier joueur proposé, sinon rien. */
export function chooseTarget(text: string, found: FoundPlayer[]): RiotId | null {
  if (!text.trim()) return null;
  const exact = parseRiotId(text);
  if (exact) return exact;
  return found.length ? { name: found[0].name, tag: found[0].tag } : null;
}

/** La clé de recherche de la base (`tracker.fold`) : sans espaces, caractères invisibles, accents ni majuscules. */
const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\s\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\u0300-\u036f]/g, '')
    .toLowerCase();

/** Un joueur proposé pour un texte plus court répond-il encore à celui-ci ? Même règle que la base. */
export function fits(player: RiotId, text: string): boolean {
  const [name, tag = ''] = text.split('#');
  return fold(player.name).startsWith(fold(name)) && fold(player.tag).startsWith(fold(tag));
}
