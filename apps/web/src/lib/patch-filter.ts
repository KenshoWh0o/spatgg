/** Filtres de la liste d'un patch. À part des données du patch : le navigateur s'en sert. */
import type { PatchRow, Way } from './patch-view';
import { normalizeSearch } from './search';

export type WayFilter = 'all' | Way | 'mine';

export function keepRow(
  row: Pick<PatchRow, 'way' | 'keys' | 'comps'>,
  { way, query, pins }: { way: WayFilter; query: string; pins: readonly string[] },
): boolean {
  if (way === 'mine' ? !row.comps.some((comp) => pins.includes(comp.id)) : way !== 'all' && row.way !== way) return false;
  return row.keys.includes(normalizeSearch(query));
}

/** Lignes montrées d'emblée dans une famille ; la suite se déplie si elle en vaut la peine. */
const FIRST = 10;
const WORTH = 5;

export const foldRows = <T>(rows: T[], filtered: boolean): [shown: T[], folded: T[]] =>
  filtered || rows.length < FIRST + WORTH ? [rows, []] : [rows.slice(0, FIRST), rows.slice(FIRST)];
