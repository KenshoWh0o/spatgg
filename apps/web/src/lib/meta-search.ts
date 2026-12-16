/**
 * Recherche de la page Méta. Chaque ligne porte data-search (nom, unités et traits normalisés) ; la saisie
 * devient des règles CSS qui masquent les autres lignes, puis les tiers restés vides, sans toucher au HTML
 * rendu par le serveur. Le filtre de style de la page (input[name="style"]) reste en CSS pur : les règles en
 * tiennent compte pour savoir si un tier est vide.
 */
import { normalizeSearch } from './search';

/** Mots de la saisie, sans accents ni majuscules. */
export const searchWords = (query: string): string[] => normalizeSearch(query).split(' ').filter(Boolean);

/** Une ligne reste si son texte contient chaque mot, même en partie (« kay » trouve Kayle). */
export const matchesWords = (text: string, words: string[]): boolean => words.every((word) => text.includes(word));

/** Mot écrit en chaîne CSS sûre : tout ce qui n'est ni lettre ni chiffre devient un échappement « \hex ». */
const cssString = (word: string) =>
  [...word].map((char) => (/[a-z0-9]/.test(char) ? char : `\\${char.codePointAt(0)!.toString(16)} `)).join('');

/** Règles à poser pendant une recherche ; `styles` : les valeurs du filtre de style autres que « toutes ». */
export function searchRules(words: string[], styles: readonly string[]): string {
  if (!words.length) return '';
  const match = words.map((word) => `[data-search*="${cssString(word)}"]`).join('');
  return [
    `[data-search]:not(${match}){display:none!important}`,
    `[data-group]:not(:has(${match})){display:none!important}`,
    ...styles.map(
      (style) =>
        `:root:has(input[name="style"][value="${style}"]:checked) [data-group]:not(:has([data-style="${style}"]${match})){display:none!important}`,
    ),
  ].join('\n');
}
