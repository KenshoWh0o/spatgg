'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Delta } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait, type UnitView } from '@/components/stage/Portrait';
import { numbers } from '@/lib/format';
import { sortRows, THIN } from '@/lib/stat-rows';
import { DataTable, Mean, RowLink, type Column } from './DataTable';
import styles from './EffectTable.module.css';
import { useNamed } from './use-columns';
import { useSort } from './use-sort';

export type EffectRow = {
  id: string;
  href: string;
  name: string;
  icon: string;
  /** Le coût d'un champion ; un objet n'en a pas. */
  cost?: number;
  delta: number | null;
  sure: boolean;
  avg: number | null;
  n: number;
  /** Part des plateaux à trois objets du champion où il porte cet objet. */
  rate?: number;
  /** L'autre composant qu'il faut. */
  partner?: string;
  holders?: UnitView[];
};

/**
 * L'effet de chaque objet sur un champion (`items`), d'un objet sur chaque porteur (`holders`), ou de chaque objet qu'un
 * composant permet de fabriquer (`made`).
 */
export function EffectTable({ kind, caption, rows }: { kind: 'items' | 'holders' | 'made'; caption: string; rows: EffectRow[] }) {
  const t = useTranslations('elementPage');
  const ts = useTranslations('statsPage');
  const units = useTranslations('metaPage.units');
  const n = numbers(useLocale());
  const named = useNamed();
  const under = (row: EffectRow) => (row.avg === null ? null : `${units('place')} ${n.place(row.avg)}`);
  const last: Record<typeof kind, Column<EffectRow>> = {
    items: {
      key: 'rate',
      label: t('held'),
      name: t('heldLong'),
      hint: t('heldText'),
      value: (row) => row.rate ?? null,
      first: 'down',
      cell: (row) => n.percent(row.rate ?? 0),
      under,
    },
    holders: { key: 'n', label: t('boards'), name: t('boards'), hint: t('boardsText'), value: (row) => row.n, first: 'down', cell: (row) => n.count(row.n), under },
    made: {
      key: 'holders',
      label: ts('columns.holders'),
      name: ts('columns.holders'),
      hint: ts('hints.holders'),
      cell: (row) => (
        <span className={styles.holders}>
          {row.holders?.map((unit) => (
            <Portrait key={unit.id} unit={unit} size="xs" />
          ))}
        </span>
      ),
    },
  };
  const head: Column<EffectRow> = {
    key: 'name',
    label: null,
    name: ts('sorts.name'),
    value: (row) => row.name,
    cell: (row) => (
      <RowLink
        to={`${row.cost ? 'unit' : 'item'}:${row.id}`}
        href={row.href}
        picture={row.cost ? <Portrait unit={{ ...row, cost: row.cost }} named={false} /> : <ItemIcon item={row} size="lg" named={false} />}
        name={row.name}
      >
        {row.partner ? <span>{t('with', { name: row.partner })}</span> : null}
      </RowLink>
    ),
  };
  const columns: Column<EffectRow>[] = [
    {
      ...named('delta'),
      value: (row) => row.delta,
      cell: (row) => (row.delta === null ? <Mean value="–" thin /> : <Delta value={row.delta} sure={row.sure} />),
      under,
    },
    { ...named('avg'), value: (row) => row.avg, cell: (row) => <Mean value={row.avg === null ? '–' : n.place(row.avg)} thin={row.n < THIN} /> },
    last[kind],
  ];
  const { sort, way, flip, onSort } = useSort(`fiche-${kind}`, [head, ...columns], 'delta');
  const { value } = [head, ...columns].find((column) => column.key === sort)!;
  const count = kind === 'holders' ? ts('unitCount', { count: rows.length }) : t('itemCount', { count: rows.length });
  return <DataTable caption={caption} count={count} head={head} columns={columns} rows={sortRows(rows, value!, way)} sort={sort} way={way} flip={flip} onSort={onSort} main="delta" />;
}
