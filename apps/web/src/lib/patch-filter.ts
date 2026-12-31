/** Le sens d'un changement et les filtres de la page d'un patch. À part de ses données : le navigateur s'en sert. */
import type { PatchChange } from '@spatgg/game-data';
import type { PatchRow } from './patch-view';
import { hasWords, wordsOf } from './search';

/** Les familles, dans l'ordre de la page. */
export const FAMILIES = ['champion', 'trait', 'item', 'augment', 'system'] as const satisfies readonly PatchRow['kind'][];
export type Family = (typeof FAMILIES)[number];
export const WAYS = ['up', 'down', 'other'] as const;
/** « other » : ni plus fort ni plus faible, ou l'un d'un côté et l'autre de l'autre, ou nouveau, ou retiré. */
export type Way = (typeof WAYS)[number];
export const wayOf = (direction: PatchChange['direction']): Way => (direction === 'up' || direction === 'down' ? direction : 'other');

export type PatchFilter = {
  family: Family | 'all';
  way: Way | 'all';
  /** Seulement ce qui touche les compos épinglées (`pins`). */
  mine: boolean;
  query: string;
  pins: readonly string[];
};
export const NO_FILTER: PatchFilter = { family: 'all', way: 'all', mine: false, query: '', pins: [] };

export type Listed<Row> = {
  list: Row[];
  /** Pour chaque choix, le nombre de lignes qu'il montrerait, les autres filtres gardés. */
  counts: { family: Record<Family | 'all', number>; way: Record<Way, number>; mine: number };
  /** La recherche ne trouve rien dans les filtres : `list` montre ce qu'elle trouve ailleurs. */
  beyond: boolean;
};

type Filtered = Pick<PatchRow, 'kind' | 'way' | 'keys' | 'comps'>;

export function listChanges<Row extends Filtered>(rows: readonly Row[], { family, way, mine, query, pins }: PatchFilter): Listed<Row> {
  const words = wordsOf(query);
  const found = rows.filter((row) => hasWords(row.keys, words));
  const inFamily = (row: Row, key: Family | 'all') => key === 'all' || row.kind === key;
  const inWay = (row: Row, key: Way | 'all') => key === 'all' || row.way === key;
  const isMine = (row: Row) => row.comps.some((comp) => pins.includes(comp.id));
  const own = mine ? found.filter(isMine) : found;

  const ofWay = own.filter((row) => inWay(row, way));
  const ofFamily = own.filter((row) => inFamily(row, family));
  const list = ofWay.filter((row) => inFamily(row, family));
  const beyond = words.length > 0 && !list.length && found.length > 0;
  const count = <Key extends string>(keys: readonly Key[], of: (key: Key) => number) => Object.fromEntries(keys.map((key) => [key, of(key)])) as Record<Key, number>;
  return {
    list: beyond ? found : list,
    counts: {
      family: count(['all', ...FAMILIES], (key) => ofWay.filter((row) => inFamily(row, key)).length),
      way: count(WAYS, (key) => ofFamily.filter((row) => inWay(row, key)).length),
      mine: found.filter((row) => inFamily(row, family) && inWay(row, way) && isMine(row)).length,
    },
    beyond,
  };
}
