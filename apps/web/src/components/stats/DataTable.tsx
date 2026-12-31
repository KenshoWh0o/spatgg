'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Menu } from '@/components/ui/Menu';
import { SortButton } from '@/components/ui/SortButton';
import { Link } from '@/i18n/navigation';
import type { Way } from '@/lib/stat-rows';
import styles from './DataTable.module.css';

export type Column<Row> = {
  key: string;
  /** Ce qui s'écrit en haut de la colonne : un mot, ou une image. */
  label: ReactNode;
  /** Son nom en toutes lettres, pour le menu du téléphone et les lecteurs d'écran. */
  name: string;
  /** Ce qu'elle mesure, en une phrase. */
  hint?: string;
  /** Sans valeur, la colonne ne se trie pas. */
  value?: (row: Row) => number | string | null;
  /** Sens du premier clic : une place moyenne se lit de la plus petite à la plus grande. */
  first?: Way;
  cell: (row: Row) => ReactNode;
  /** Sur ordinateur, la colonne ne prend que sa place : l'espace en trop va aux autres. */
  fit?: boolean;
  /** Téléphone : ce qui s'écrit sous le chiffre du tri. */
  under?: (row: Row) => ReactNode;
};

/**
 * Le tableau de statistiques du site. Ses titres restent sous l'en-tête quand on descend. Sur ordinateur, toutes les
 * colonnes ; au téléphone, le nom et le chiffre du tri, qu'on choisit dans un menu : rien ne défile de côté.
 */
export function DataTable<Row extends { id: string }>({
  caption,
  count,
  head,
  columns,
  rows,
  sort,
  way,
  flip,
  onSort,
  main,
}: {
  caption: string;
  /** « 94 champions » : le titre de la première colonne, qui range aussi par nom. */
  count: string;
  head: Column<Row>;
  columns: Column<Row>[];
  rows: Row[];
  sort: string;
  way: Way;
  flip: boolean;
  onSort: (key: string) => void;
  /** Le chiffre que le téléphone montre quand on range par nom. */
  main: string;
}) {
  const t = useTranslations('ui');
  const shown = sort === head.key ? main : sort;
  const sorted = (column: Column<Row>) => (column.key === sort ? (way === 'up' ? 'ascending' : 'descending') : undefined);
  const title = (column: Column<Row>) =>
    column.value ? (
      <SortButton cell on={column.key === sort} flip={flip} hint={column.hint} onClick={() => onSort(column.key)}>
        {typeof column.label === 'string' ? null : <span className="sr-only">{column.name}</span>}
        {column.label}
      </SortButton>
    ) : (
      <span data-tip={column.hint ? `text:${column.hint}` : undefined}>{column.label}</span>
    );
  return (
    <div className={styles.box}>
      <table className={styles.table}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" data-columns="" aria-sort={sorted(head)}>
              <span className={styles.wide}>
                <SortButton cell on={head.key === sort} flip={flip} onClick={() => onSort(head.key)}>
                  <span className="sr-only">{head.name}, </span>
                  {count}
                </SortButton>
              </span>
              <span className={styles.phone}>{count}</span>
            </th>
            {columns.map((column) => (
              <th key={column.key} scope="col" data-fit={column.fit} aria-sort={sorted(column)} data-shown={column.key === shown || undefined}>
                <span className={styles.wide}>{title(column)}</span>
                {column.key === shown ? (
                  <Menu
                    label={t('sortBy')}
                    value={sort}
                    options={[head, ...columns].filter((c) => c.value).map((c) => ({ value: c.key, label: c.name }))}
                    onPick={onSort}
                    className={styles.menu}
                  />
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-row="">
              <th scope="row">{head.cell(row)}</th>
              {columns.map((column) => (
                <td key={column.key} data-active={column.key === sort || undefined} data-shown={column.key === shown || undefined}>
                  {column.cell(row)}
                  {column.key === shown && column.under ? <small className={styles.under}>{column.under(row)}</small> : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * La première cellule d'une ligne : l'image, le nom, et ce qui le précise. Le lien couvre toute la ligne. `to` : ce que la
 * fiche dit d'elle-même quand on en revient (« unit:DA_Jax19 »). `line` : la précision tient toujours à côté du nom sur
 * ordinateur.
 */
export const RowLink = ({
  to,
  href,
  picture,
  name,
  line,
  children,
}: {
  to: string;
  href: string;
  picture: ReactNode;
  name: string;
  line?: boolean;
  children?: ReactNode;
}) => (
  <Link href={href} prefetch={false} className={styles.link} data-element={to}>
    {picture}
    <span className={styles.label} data-line={line}>
      <b>{name}</b>
      {children}
    </span>
  </Link>
);

/** Une moyenne, et la part des plateaux qu'elle décrit. `thin` : trop peu de plateaux pour s'y fier. */
export const Mean = ({ value, share, thin }: { value: string; share?: string; thin?: boolean }) => (
  <span className={styles.mean} data-thin={thin || undefined}>
    <span>{value}</span>
    {share ? <small>{share}</small> : null}
  </span>
);
