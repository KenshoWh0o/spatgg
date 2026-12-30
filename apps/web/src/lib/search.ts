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

/** Les mots d'une recherche, normalisés. */
export const wordsOf = (query: string): string[] => normalizeSearch(query).split(' ').filter(Boolean);

const LETTER = /[\p{L}\p{N}]/u;
function startsWord(text: string, word: string): boolean {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) if (at === 0 || !LETTER.test(text[at - 1])) return true;
  return false;
}

/**
 * Filtre de tous les tableaux : chaque mot tapé se trouve dans les mots-clés de la ligne. Jusqu'à trois caractères, il
 * doit commencer un mot : « ie » trouve la Lame d'infini (Infinity Edge), pas toutes les « séries ».
 */
export const hasWords = (keys: string, words: string[]): boolean =>
  words.every((word) => (word.length > 3 ? keys.includes(word) : startsWord(keys, word)));

/**
 * Un filtre, souvent retenu de la visite d'avant, ne doit jamais cacher ce qu'on tape : si la recherche ne trouve rien
 * dans le filtre, on montre ce qu'elle trouve ailleurs, et `beyond` permet de le dire.
 */
export function findRows<Row extends { keys: string }>(
  rows: readonly Row[],
  query: string,
  inFilter: (row: Row) => boolean,
): { rows: Row[]; beyond: boolean } {
  const words = wordsOf(query);
  const found = rows.filter((row) => hasWords(row.keys, words));
  const kept = found.filter(inFilter);
  return kept.length || !words.length ? { rows: kept, beyond: false } : { rows: found, beyond: found.length > 0 };
}

/** Ce qu'on peut chercher dans la palette (Ctrl+K). */
export type SearchKind = 'comp' | 'champion' | 'trait' | 'item' | 'augment' | 'page';

/**
 * Une entrée de la palette. `icon` : adresse d'une image, ou, pour une page, le nom d'une icône
 * d'interface (components/icons/Icon). `keys` : autres mots qui mènent à l'entrée (unités d'une compo,
 * traits d'un champion…), déjà normalisés.
 */
export type SearchEntry = {
  kind: SearchKind;
  label: string;
  sub: string;
  href: string;
  icon: string | null;
  keys: string;
  /** Ses autres noms : l'anglais sur une page en français, les initiales d'un objet. */
  alias?: string[];
  /** Coût du champion (couleur de la bordure). */
  cost?: number;
};

const KIND_ORDER: SearchKind[] = ['comp', 'champion', 'trait', 'item', 'augment', 'page'];

/** Sans ponctuation : « k/da » se lit « kda ». */
const bare = (text: string) => text.replace(/[^\p{L}\p{N}\s]/gu, '');

/** Mots-clés d'une ligne de tableau : normalisés, avec et sans ponctuation, pour un simple `includes`. */
export function searchKeys(texts: string[]): string {
  const keys = normalizeSearch(texts.join(' '));
  const plain = bare(keys);
  return plain === keys ? keys : `${keys} ${plain}`;
}

/**
 * 0 : le libellé commence par la recherche, ou c'est exactement un autre nom de la chose ; 1 : un de ses mots, ou un
 * autre nom, commence par elle ; 2 : le libellé ou un autre nom la contient ; 3 : les mots-clés ; -1 : rien.
 */
function rank(entry: SearchEntry, query: string, plain: string): number {
  const label = normalizeSearch(entry.label);
  const starts = (text: string) => text.startsWith(query) || (plain !== '' && text.startsWith(plain));
  const others = (entry.alias ?? []).map(normalizeSearch);
  if (starts(label) || starts(bare(label)) || others.includes(query)) return 0;
  if (label.split(/[^\p{L}\p{N}]+/u).some((word) => word !== '' && starts(word)) || others.some(starts)) return 1;
  if ([label, ...others].some((name) => name.includes(query) || (plain !== '' && bare(name).includes(plain)))) return 2;
  const keys = normalizeSearch(entry.keys);
  if (keys.includes(query) || (plain !== '' && bare(keys).includes(plain))) return 3;
  return -1;
}

/**
 * Résultats de la palette, du plus au moins pertinent ; à pertinence égale, par type (compo, champion,
 * trait, objet, augment, page) puis dans l'ordre des entrées (les compos y sont de la meilleure à la moins bonne).
 * Une recherche vide propose les 5 premières compos, puis les pages.
 */
export function searchEntries(entries: SearchEntry[], query: string, limit = 12): SearchEntry[] {
  const q = normalizeSearch(query);
  if (!q) {
    return [...entries.filter((e) => e.kind === 'comp').slice(0, 5), ...entries.filter((e) => e.kind === 'page')];
  }
  const plain = bare(q).trim();
  return entries
    .map((entry, index) => ({ entry, index, rank: rank(entry, q, plain) }))
    .filter((x) => x.rank >= 0)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        KIND_ORDER.indexOf(a.entry.kind) - KIND_ORDER.indexOf(b.entry.kind) ||
        a.index - b.index,
    )
    .slice(0, limit)
    .map((x) => x.entry);
}
