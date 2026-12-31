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
 * Jusqu'à trois caractères, un mot tapé doit en commencer un : « ie » trouve la Lame d'infini (Infinity Edge), pas
 * toutes les « séries ». À partir de quatre, il peut être n'importe où.
 */
const within = (text: string, word: string) => (word.length > 3 ? text.includes(word) : startsWord(text, word));

/** Filtre de tous les tableaux : chaque mot tapé se trouve dans les mots-clés de la ligne. */
export const hasWords = (keys: string, words: string[]): boolean => words.every((word) => within(keys, word));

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

/** Un résultat. `why` : les noms qui l'ont fait sortir, quand ce n'est pas le sien (une unité d'une compo, un composant). */
export type Found = SearchEntry & { why?: string[] };

const KIND_ORDER: SearchKind[] = ['comp', 'champion', 'trait', 'item', 'augment', 'page'];

/** Sans ponctuation : « k/da » se lit « kda ». */
const bare = (text: string) => text.replace(/[^\p{L}\p{N}\s]/gu, '');

/** Mots-clés d'une ligne de tableau : normalisés, avec et sans ponctuation, pour un simple `includes`. */
export function searchKeys(texts: string[]): string {
  const keys = normalizeSearch(texts.join(' '));
  const plain = bare(keys);
  return plain === keys ? keys : `${keys} ${plain}`;
}

/** Les textes d'une entrée, normalisés une fois : la palette les relit à chaque frappe. */
type Texts = { label: string; others: string[]; names: string; keys: string };
const known = new WeakMap<SearchEntry, Texts>();
function textsOf(entry: SearchEntry): Texts {
  let texts = known.get(entry);
  if (!texts) {
    const label = normalizeSearch(entry.label);
    const others = (entry.alias ?? []).map(normalizeSearch);
    texts = { label, others, names: searchKeys([label, ...others]), keys: searchKeys([entry.keys]) };
    known.set(entry, texts);
  }
  return texts;
}

/**
 * Du plus proche au plus lointain. 0 : le libellé commence par la recherche, mots entiers, ou c'est exactement un autre
 * nom de la chose ; 1 : il commence par elle ; 2 : un de ses mots, ou un autre nom, commence par elle ; 3 : elle est
 * dans un de ses noms ; 4 : dans les mots-clés ; 5 : tous les mots tapés s'y trouvent, dans un autre ordre ; -1 : rien.
 */
function rank(entry: SearchEntry, query: string, plain: string): number {
  const { label, others, names, keys } = textsOf(entry);
  const asked = plain && plain !== query ? [query, plain] : [query];
  const starts = (text: string) => asked.some((q) => text.startsWith(q));
  const whole = (text: string) => asked.some((q) => text.startsWith(q) && !LETTER.test(text[q.length] ?? ''));
  if (whole(label) || whole(bare(label)) || others.includes(query)) return 0;
  if (starts(label) || starts(bare(label))) return 1;
  if (label.split(/[^\p{L}\p{N}]+/u).some((word) => word !== '' && starts(word)) || others.some(starts)) return 2;
  if (asked.some((q) => within(names, q))) return 3;
  if (asked.some((q) => within(keys, q))) return 4;
  const words = wordsOf(query);
  return words.length > 1 && hasWords(`${names} ${keys}`, words) ? 5 : -1;
}

/** Ce qui a un nom à citer ; les traits d'un champion, eux, sont déjà écrits sous le sien. */
const NAMED: SearchKind[] = ['champion', 'trait', 'item'];

function reasons(entry: SearchEntry, words: string[], entries: SearchEntry[]): string[] {
  if (entry.kind === 'champion' || entry.kind === 'page') return [];
  const { names, keys } = textsOf(entry);
  const cites = (e: SearchEntry, word: string) =>
    NAMED.includes(e.kind) && within(textsOf(e).names, word) && ` ${keys} `.includes(` ${textsOf(e).label} `);
  const cited = words.filter((word) => !within(names, word)).map((word) => entries.find((e) => cites(e, word))?.label);
  return [...new Set(cited.filter((name) => name !== undefined))];
}

/**
 * Résultats de la palette, du plus au moins pertinent ; à pertinence égale, par type (compo, champion,
 * trait, objet, augment, page) puis dans l'ordre des entrées (les compos y sont de la meilleure à la moins bonne).
 * Une recherche vide propose les 5 premières compos, puis les pages.
 */
export function searchEntries(entries: SearchEntry[], query: string, limit = 12): Found[] {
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
    .map(({ entry, rank }) => {
      const why = rank < 4 ? [] : reasons(entry, wordsOf(q), entries);
      return why.length ? { ...entry, why } : entry;
    });
}

/**
 * Fautes de frappe entre `typed` et le début de `name` (qui n'est peut-être pas fini) : une lettre en trop, oubliée,
 * changée, ou deux voisines inversées valent chacune une faute.
 */
function slips(typed: string, name: string): number {
  let before: number[] = [];
  let row = Array.from({ length: name.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= name.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(typed[i - 1] !== name[j - 1]));
      if (i > 1 && j > 1 && typed[i - 1] === name[j - 2] && typed[i - 2] === name[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    [before, row] = [row, next];
  }
  return Math.min(...row);
}

/**
 * Quand rien ne correspond : ce qui ressemble le plus à ce qu'on a tapé. Une faute permise dès quatre lettres, deux dès
 * huit ; en dessous, tout se ressemblerait.
 */
export function nearEntries(entries: SearchEntry[], query: string, limit = 5): SearchEntry[] {
  const typed = bare(normalizeSearch(query)).trim();
  const allowed = typed.length < 4 ? 0 : typed.length < 8 ? 1 : 2;
  if (!allowed) return [];
  const distance = (entry: SearchEntry) => {
    const { label, others } = textsOf(entry);
    const names = [label, ...others].map(bare);
    // Le nom entier, puis chaque suite de mots qui le finit : « Shojin » se trouve dans « Lance de Shojin ».
    const starts = names.flatMap((name) => name.split(' ').map((_, i, words) => words.slice(i).join(' ')));
    // Deux lettres inversées, ou la première oubliée : le mot commence quand même par l'une des deux premières.
    return Math.min(...starts.filter((name) => name.slice(0, 2).includes(typed[0])).map((name) => slips(typed, name)), Infinity);
  };
  return entries
    .map((entry, index) => ({ entry, index, far: distance(entry) }))
    .filter((x) => x.far <= allowed)
    .sort((a, b) => a.far - b.far || KIND_ORDER.indexOf(a.entry.kind) - KIND_ORDER.indexOf(b.entry.kind) || a.index - b.index)
    .slice(0, limit)
    .map((x) => x.entry);
}
