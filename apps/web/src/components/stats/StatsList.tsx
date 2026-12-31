import { useTranslations } from 'next-intl';
import { Arrival } from '@/components/meta/Arrival';
import { Beyond } from '@/components/ui/Beyond';
import { leaveList } from '@/lib/come-back';
import { sortRows } from '@/lib/stat-rows';
import { DataTable, type Column } from './DataTable';
import styles from './StatsList.module.css';
import { useSort } from './use-sort';

/** Un tableau trié, ou la phrase qui dit que rien ne correspond. On y revient à la ligne qu'on a quittée. */
export function StatsList<Row extends { id: string }>({
  name,
  caption,
  count,
  found,
  head,
  columns,
  initial,
}: {
  /** Sous quel nom l'appareil retient le tri. */
  name: string;
  caption: string;
  count: string;
  /** Ce que trouvent les filtres et la recherche (findRows). */
  found: { rows: Row[]; beyond: boolean };
  head: Column<Row>;
  columns: Column<Row>[];
  initial: string;
}) {
  const t = useTranslations('statsPage');
  const all = [head, ...columns];
  const { sort, way, flip, onSort } = useSort(name, all, initial);
  const { value } = all.find((column) => column.key === sort)!;
  return (
    <div
      className={styles.list}
      onClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest('a')) leaveList();
      }}
    >
      <Arrival link="data-element" />
      {found.beyond ? <Beyond /> : null}
      {found.rows.length ? (
        <DataTable caption={caption} count={count} head={head} columns={columns} rows={sortRows(found.rows, value!, way)} sort={sort} way={way} flip={flip} onSort={onSort} main="avg" />
      ) : (
        <p role="status" className={styles.none}>
          {t('none')}
        </p>
      )}
    </div>
  );
}
