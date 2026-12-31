'use client';

import { Arrival } from '@/components/meta/Arrival';
import { CompTable } from '@/components/meta/CompTable';
import { useRows } from '@/components/meta/use-rows';
import type { CompRows } from '@/lib/comp-rows';

/** Les meilleures compos, dans le même tableau que Méta : mêmes lignes, mêmes boutons, mêmes touches. */
export function BestComps({ rows, units, items, previous, label }: CompRows & { previous: string | null; label: string }) {
  const { actionsOf, onRowKey, leave } = useRows(rows);
  return (
    <div onKeyDown={(event) => onRowKey(event)} onClickCapture={(event) => leave(event, rows.map((row) => row.id), label)}>
      <Arrival />
      <CompTable rows={rows} units={units} items={items} sort="avg" previous={previous} actionsOf={actionsOf} label={label} />
    </div>
  );
}
