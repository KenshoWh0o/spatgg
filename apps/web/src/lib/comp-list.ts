/** La liste des compos : ses filtres, ses tris, sa recherche, et la compo d'avant ou d'après quand on ouvre une fiche. */
import type { CompRowView } from './comp-rows';
import { findRows, hasWords, wordsOf } from './search';

export const FILTERS = ['all', 'reroll', 'carry4', 'carry5', 'pins'] as const;
export type Filter = (typeof FILTERS)[number];
export const SORTS = ['avg', 'top4', 'win', 'pick'] as const;
export type Sort = (typeof SORTS)[number];

export type ListChoice = {
  filter: Filter;
  sort: Sort;
  /** Vrai après un second clic sur le même tri. */
  flip?: boolean;
  query?: string;
  pins?: readonly string[];
};
export type Listed = {
  list: CompRowView[];
  counts: Record<Filter, number>;
  /** La recherche ne trouve rien dans le filtre : `list` montre ce qu'elle trouve ailleurs. */
  beyond: boolean;
};

const keeps = (filter: Filter, row: CompRowView, pins: readonly string[]) =>
  filter === 'all' || (filter === 'pins' ? pins.includes(row.id) : filter === 'reroll' ? row.style.startsWith('reroll') : row.style === filter);

export function listComps(rows: readonly CompRowView[], { filter, sort, flip = false, query = '', pins = [] }: ListChoice): Listed {
  const words = wordsOf(query);
  const matching = rows.filter((row) => hasWords(row.keys, words));
  const counts = Object.fromEntries(FILTERS.map((key) => [key, matching.filter((row) => keeps(key, row, pins)).length])) as Listed['counts'];
  const { rows: found, beyond } = findRows(rows, query, (row) => keeps(filter, row, pins));
  // Une place moyenne est bonne quand elle est basse ; les trois autres chiffres, quand ils sont hauts.
  const list = [...found].sort((a, b) => (sort === 'avg' ? a.avg - b.avg : b[sort] - a[sort]));
  return { list: flip ? list.reverse() : list, counts, beyond };
}

export type Around = { at: number; count: number; prev: string | null; next: string | null };

/** La place d'une compo dans une liste et ses deux voisines, en rond. Absente de la liste, on prend `all`. */
export function around(ids: readonly string[], id: string, all: readonly string[] = ids): Around {
  const list = ids.includes(id) ? ids : all;
  const at = list.indexOf(id);
  const count = list.length;
  if (at < 0 || count < 2) return { at, count, prev: null, next: null };
  return { at, count, prev: list[(at - 1 + count) % count], next: list[(at + 1) % count] };
}

export type Trail = { ids: string[]; label: string };
const TRAIL = 'spatgg:liste';

/** Retient, le temps de l'onglet, la liste d'où l'on ouvre une fiche et le nom de son filtre. */
export function leaveTrail(ids: readonly string[], label: string) {
  try {
    window.sessionStorage.setItem(TRAIL, JSON.stringify({ ids, label } satisfies { ids: readonly string[]; label: string }));
  } catch {
    // Stockage refusé : la fiche suivra le classement complet.
  }
}

/** Ce qui est retenu, tel quel : une chaîne se compare d'un rendu à l'autre. */
export function storedTrail(): string | null {
  try {
    return window.sessionStorage.getItem(TRAIL);
  } catch {
    return null;
  }
}

/** La liste retenue, si la compo en fait partie. */
export function readTrail(id: string, stored: string | null = storedTrail()): Trail | null {
  try {
    const kept: unknown = JSON.parse(stored ?? 'null');
    if (!kept || typeof kept !== 'object' || !('ids' in kept) || !('label' in kept)) return null;
    const { ids, label } = kept;
    if (!Array.isArray(ids) || !ids.every((x): x is string => typeof x === 'string') || typeof label !== 'string') return null;
    return ids.includes(id) ? { ids, label } : null;
  } catch {
    return null;
  }
}
