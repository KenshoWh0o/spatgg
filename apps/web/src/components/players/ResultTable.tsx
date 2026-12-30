import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import styles from './ResultTable.module.css';

export type ResultRow = { id: string; href: string; picture: ReactNode; name: ReactNode; n: number; avg: number; everyone: number | null };

/** Assez de parties pour teinter une moyenne : en dessous, le chiffre reste neutre. */
const ENOUGH = 5;

function Rows({ rows }: { rows: ResultRow[] }) {
  const n = numbers(useLocale());
  return rows.map((row) => (
    <tr key={row.id}>
      <th scope="row">
        <Link href={row.href} prefetch={false}>
          {row.picture}
          <span className={styles.name}>{row.name}</span>
        </Link>
      </th>
      <td>{n.count(row.n)}</td>
      <td>
        <strong data-tier={row.n >= ENOUGH ? averageTier(row.avg) : undefined}>{n.place(row.avg)}</strong>
      </td>
      <td className={styles.everyone}>{row.everyone === null ? null : n.place(row.everyone)}</td>
    </tr>
  ));
}

/**
 * Ce qu'un joueur joue, du plus au moins joué, avec sa place moyenne à côté de celle de tout le monde.
 * Les premières lignes suffisent ; le reste se déplie.
 */
export function ResultTable({
  kind,
  rows,
  first = 6,
  max = 24,
}: {
  kind: 'comp' | 'units' | 'items' | 'traits';
  rows: ResultRow[];
  first?: number;
  max?: number;
}) {
  const t = useTranslations('player.table');
  const rest = rows.slice(first, max);
  const head = (
    <tr>
      <th scope="col">{t(kind)}</th>
      <th scope="col">{t('games')}</th>
      <th scope="col">{t('mine')}</th>
      <th scope="col">{t('everyone')}</th>
    </tr>
  );
  return (
    <div className={styles.results}>
      <table>
        <thead>{head}</thead>
        <tbody>
          <Rows rows={rows.slice(0, first)} />
        </tbody>
      </table>
      {rest.length ? (
        <details>
          <summary>{t(kind === 'comp' ? 'more' : 'moreUnits', { count: rest.length })}</summary>
          <table>
            <thead className="sr-only">{head}</thead>
            <tbody>
              <Rows rows={rest} />
            </tbody>
          </table>
        </details>
      ) : null}
    </div>
  );
}
