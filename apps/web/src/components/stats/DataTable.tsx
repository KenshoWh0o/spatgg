'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Way } from '@/lib/stat-rows';
import styles from './DataTable.module.css';

export type Column<Row> = {
  key: string;
  label: ReactNode;
  /** Le nom de la colonne en toutes lettres, quand `label` est une image ou une abréviation. */
  name?: string;
  /** Sans valeur, la colonne ne se trie pas. */
  value?: (row: Row) => number | string | null;
  /** Sens du premier clic : une place moyenne se lit de la plus petite à la plus grande. */
  first?: Way;
  cell: (row: Row) => ReactNode;
};

/**
 * Le tableau de statistiques du site. Toutes les colonnes tiennent sur un ordinateur ; un téléphone montre le nom,
 * la colonne principale et celle qu'on a choisi de trier, sans défilement de côté.
 */
export function DataTable<Row extends { id: string }>({
  caption,
  head,
  columns,
  rows,
  sort,
  way,
  onSort,
  main,
  second,
}: {
  caption: string;
  head: Column<Row>;
  columns: Column<Row>[];
  rows: Row[];
  sort: string;
  way: Way;
  onSort: (key: string) => void;
  /** Colonne toujours montrée sur téléphone, et celle qui l'accompagne quand on trie par la première. */
  main: string;
  second: string;
}) {
  const t = useTranslations('statsPage');
  const shown = new Set([main, sort === main || sort === head.key ? second : sort]);
  const text = (column: Column<Row>) =>
    column.name ? (
      <>
        <span className="sr-only">{column.name}</span>
        <span aria-hidden="true">{column.label}</span>
      </>
    ) : (
      column.label
    );
  const label = (column: Column<Row>) =>
    column.value ? (
      <button type="button" onClick={() => onSort(column.key)}>
        {text(column)}
        <span className={styles.way} aria-hidden="true" />
      </button>
    ) : (
      text(column)
    );
  const sorted = (column: Column<Row>) =>
    column.value && column.key === sort ? (way === 'up' ? 'ascending' : 'descending') : undefined;
  return (
    <div className={styles.wrap}>
      <label className={styles.phone}>
        {t('sortBy')}
        <select value={sort} onChange={(event) => onSort(event.target.value)}>
          {[head, ...columns]
            .filter((column) => column.value)
            .map((column) => (
              <option key={column.key} value={column.key}>
                {column.name ?? (column.label as string)}
              </option>
            ))}
        </select>
      </label>
      <table className={styles.table}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" aria-sort={sorted(head)}>
              {label(head)}
            </th>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={sorted(column)}
                data-shown={shown.has(column.key) || undefined}
              >
                {label(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{head.cell(row)}</th>
              {columns.map((column) => (
                <td key={column.key} data-active={column.key === sort || undefined} data-shown={shown.has(column.key) || undefined}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
