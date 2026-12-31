import { useState } from 'react';
import { useRemembered } from '@/lib/remember';
import type { Way } from '@/lib/stat-rows';

type Sortable = { key: string; value?: unknown; first?: Way };

/** Le tri d'un tableau : la colonne est retenue d'une visite à l'autre ; un second clic la retourne (`flip`). */
export function useSort(name: string, columns: Sortable[], initial: string) {
  const keys = columns.filter((column) => column.value).map((column) => column.key);
  const [sort, setSort] = useRemembered(`${name}-tri`, keys, initial);
  const [flip, setFlip] = useState(false);
  const first = columns.find((column) => column.key === sort)?.first ?? 'up';
  const way: Way = flip ? (first === 'up' ? 'down' : 'up') : first;
  const onSort = (key: string) => {
    setFlip(key === sort ? !flip : false);
    if (key !== sort) setSort(key);
  };
  return { sort, way, flip, onSort };
}
