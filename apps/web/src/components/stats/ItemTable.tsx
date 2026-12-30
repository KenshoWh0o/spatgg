'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg, Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import { sortRows, type ItemRow } from '@/lib/stat-rows';
import { DataTable, type Column } from './DataTable';
import styles from './StatTables.module.css';
import { useSort } from './use-sort';

const KINDS = ['standard', 'emblem', 'artifact', 'radiant', 'other'] as const;

/** Les objets, rangés par ce qu'ils apportent à leur porteur. On ne compare que des objets de même famille. */
export function ItemTable({ rows }: { rows: ItemRow[] }) {
  const t = useTranslations('statsPage');
  const n = numbers(useLocale());
  const [kind, setKind] = useRemembered('stats-kind', KINDS, 'standard');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);
  const search = normalizeSearch(useDeferredValue(query));

  const head: Column<ItemRow> = {
    key: 'name',
    label: t('item'),
    value: (row) => row.name,
    cell: (row) => (
      <Link href={row.href} prefetch={false} className={styles.element}>
        <ItemIcon item={row} named={false} />
        <span className={styles.label}>
          <b>{row.name}</b>
          {row.recipe.length ? (
            <span className={styles.recipe}>
              {row.recipe.map((component, i) => (
                <img key={i} src={component.icon} alt={component.name} width={32} height={32} loading="lazy" decoding="async" />
              ))}
            </span>
          ) : null}
        </span>
      </Link>
    ),
  };
  const columns: Column<ItemRow>[] = [
    {
      key: 'delta',
      label: t('effect'),
      value: (row) => row.delta,
      cell: (row) => (row.delta === null ? <span className={styles.none}>–</span> : <Delta value={row.delta} sure={row.sure} />),
    },
    { key: 'avg', label: t('avg'), value: (row) => row.avg, cell: (row) => <Avg value={row.avg} thin={row.n < 100} /> },
    { key: 'top4', label: t('top4'), value: (row) => row.top4, first: 'down', cell: (row) => n.percent(row.top4) },
    { key: 'win', label: t('win'), value: (row) => row.win, first: 'down', cell: (row) => n.percent(row.win) },
    { key: 'perGame', label: t('perGame'), value: (row) => row.perGame, first: 'down', cell: (row) => n.short(row.perGame) },
    {
      key: 'holders',
      label: t('holders'),
      cell: (row) => (
        <span className={styles.holders}>
          {row.holders.map((holder) => (
            <span key={holder.unit.id} className={styles.holder}>
              <Portrait unit={holder.unit} size="xs" />
              <small>{n.signed(holder.delta)}</small>
            </span>
          ))}
        </span>
      ),
    },
    { key: 'places', label: t('places'), cell: (row) => <Equalizer places={row.places} hidden /> },
  ];
  const { sort, way, onSort } = useSort('stats-items', [head, ...columns], 'delta');
  const column = [head, ...columns].find((c) => c.key === sort)!;
  const { rows: shown, beyond } = useMemo(() => findRows(rows, search, (row) => row.kind === kind), [rows, kind, search]);

  return (
    <div className={styles.page}>
      <section className={styles.all} aria-labelledby="tableau-titre">
        <div className={styles.bar}>
          <fieldset className={controls.chips}>
            <legend className="sr-only">{t('kindLabel')}</legend>
            {KINDS.map((key) => (
              <label key={key} className={controls.chip}>
                <input type="radio" name="kind" value={key} checked={kind === key} onChange={() => setKind(key)} />
                {t(`kinds.${key}`)}
              </label>
            ))}
          </fieldset>
          <label className={`${controls.field} ${styles.search}`}>
            <Icon name="search" small />
            <span className="sr-only">{t('filterItems')}</span>
            <input
              ref={input}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('itemsPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        <h2 id="tableau-titre">{beyond ? t('itemsFound', { count: shown.length }) : t('itemCount', { count: shown.length, kind })}</h2>
        <p>{t('effectText')}</p>
        {beyond ? <Beyond /> : null}
        {shown.length ? (
          <DataTable
            caption={t('item')}
            head={head}
            columns={columns}
            rows={sortRows(shown, column.value!, way)}
            sort={sort}
            way={way}
            onSort={onSort}
            main="delta"
            second="avg"
          />
        ) : (
          <p role="status">{t('none')}</p>
        )}
      </section>
    </div>
  );
}
