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

/** 0 : le libellé commence par la recherche ; 1 : un de ses mots ; 2 : il la contient ; 3 : les mots-clés ; -1 : rien. */
function rank(entry: SearchEntry, query: string, plain: string): number {
  const label = normalizeSearch(entry.label);
  const starts = (text: string) => text.startsWith(query) || (plain !== '' && text.startsWith(plain));
  if (starts(label) || starts(bare(label))) return 0;
  if (label.split(/[^\p{L}\p{N}]+/u).some((word) => word !== '' && starts(word))) return 1;
  if (label.includes(query) || (plain !== '' && bare(label).includes(plain))) return 2;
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
