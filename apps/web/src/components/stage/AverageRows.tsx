import type { ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import styles from './AverageRows.module.css';

export type AverageRow = { key: string; label: ReactNode; avg: number; share?: number };

/** Des places moyennes à comparer : une barre d'autant plus longue que la place est bonne, puis la part des plateaux. */
export function AverageRows({ rows }: { rows: AverageRow[] }) {
  const n = numbers(useLocale());
  return (
    <ul className={styles.rows}>
      {rows.map((row) => (
        <li key={row.key} data-tier={averageTier(row.avg)}>
          <span className={styles.label}>{row.label}</span>
          <span className={styles.meter} style={{ ['--w' as string]: (8.5 - row.avg) / 7.5 }} />
          <strong>{n.place(row.avg)}</strong>
          <span className={styles.share}>{row.share === undefined ? null : n.percent(row.share)}</span>
        </li>
      ))}
    </ul>
  );
}
