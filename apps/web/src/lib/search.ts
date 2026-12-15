/**
 * Recherche du site : on compare des textes « normalisés », sans accents, sans majuscules et sans espaces en
 * trop. Taper « seraphine » trouve « Séraphine », « kda » ne trouve pas « K/DA » (la barre compte).
 */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Vrai si `text` contient la recherche, accents et majuscules ignorés ; une recherche vide laisse tout passer. */
export function matchesSearch(text: string, query: string): boolean {
  const q = normalizeSearch(query);
  return !q || normalizeSearch(text).includes(q);
}
