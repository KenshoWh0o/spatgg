'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg, Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { Portrait } from '@/components/stage/Portrait';
import { Stars } from '@/components/stage/Stars';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import { bestCarriers, sortRows, type Part, type UnitRow } from '@/lib/stat-rows';
import { DataTable, type Column } from './DataTable';
import { Podium } from './Podium';
import styles from './StatTables.module.css';
import { useSort } from './use-sort';

const COSTS = ['all', '1', '2', '3', '4', '5', '7'] as const;
/** Moins de plateaux que ça : le chiffre reste, sans couleur. */
const THIN = 100;

/** Une moyenne et, dessous, la part des plateaux qu'elle décrit. */
function PartCell({ part }: { part: Part | null }) {
  const n = numbers(useLocale());
  if (!part) return <span className={styles.none}>–</span>;
  return (
    <span className={styles.part}>
      <Avg value={part.avg} thin={part.n < THIN} />
      <small>{n.percent(part.share)}</small>
    </span>
  );
}

export function ChampionTable({ rows }: { rows: UnitRow[] }) {
  const t = useTranslations('statsPage');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const [cost, setCost] = useRemembered('stats-cost', COSTS, 'all');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);
  const search = normalizeSearch(useDeferredValue(query));

  const head: Column<UnitRow> = {
    key: 'name',
    label: t('champion'),
    value: (row) => row.name,
    cell: (row) => (
      <Link href={row.href} prefetch={false} className={styles.element}>
        <Portrait unit={row} size="sm" named={false} />
        <span className={styles.label}>
          <b>{row.name}</b>
          <small>{row.traits}</small>
        </span>
      </Link>
    ),
  };
  const star = (count: 1 | 2 | 3): Column<UnitRow> => ({
    key: `s${count}`,
    label: <Stars count={count} />,
    name: tu('stars', { count }),
    value: (row) => row.stars[count - 1]?.avg ?? null,
    cell: (row) => <PartCell part={row.stars[count - 1]} />,
  });
  const columns: Column<UnitRow>[] = [
    {
      key: 'avg',
      label: t('avg'),
      value: (row) => row.avg,
      cell: (row) => (
        <span className={styles.withTrend}>
          {row.trend && row.trend !== 'steady' ? (
            <span className={styles.trend} data-way={row.trend}>
              <span className="sr-only">{t(row.trend === 'up' ? 'better' : 'worse')}</span>
            </span>
          ) : null}
          <Avg value={row.avg} thin={row.n < THIN} />
        </span>
      ),
    },
    { key: 'vsCost', label: t('vsCost'), value: (row) => row.vsCost, cell: (row) => <Delta value={row.vsCost} sure={row.sure} /> },
    star(1),
    star(2),
    star(3),
    { key: 'full', label: t('full'), value: (row) => row.full?.avg ?? null, cell: (row) => <PartCell part={row.full} /> },
    { key: 'top4', label: t('top4'), value: (row) => row.top4, first: 'down', cell: (row) => n.percent(row.top4) },
    { key: 'win', label: t('win'), value: (row) => row.win, first: 'down', cell: (row) => n.percent(row.win) },
    { key: 'pick', label: t('pick'), value: (row) => row.pick, first: 'down', cell: (row) => n.percent(row.pick) },
    { key: 'places', label: t('places'), cell: (row) => <Equalizer places={row.places} hidden /> },
  ];
  const { sort, way, onSort } = useSort('stats-units', [head, ...columns], 'vsCost');
  const column = [head, ...columns].find((c) => c.key === sort)!;

  const { rows: shown, beyond } = useMemo(
    () => findRows(rows, search, (row) => cost === 'all' || row.cost === Number(cost)),
    [rows, cost, search],
  );
  const stars = useMemo(() => bestCarriers(rows, cost === 'all' ? null : Number(cost)), [rows, cost]);

  return (
    <div className={styles.page}>
      <fieldset className={controls.chips}>
        <legend className="sr-only">{t('costLabel')}</legend>
        {COSTS.map((key) => (
          <label key={key} className={controls.chip}>
            <input type="radio" name="cost" value={key} checked={cost === key} onChange={() => setCost(key)} />
            {key === 'all' ? null : <span className={styles.cost} data-cost={key} aria-hidden="true" />}
            {key === 'all' ? tu('all') : tu('cost', { cost: key })}
          </label>
        ))}
      </fieldset>

      {stars.length >= 3 ? (
        <section className={styles.best} aria-labelledby="podium-titre">
          <h2 id="podium-titre">{cost === 'all' ? t('podiumAll') : t('podiumCost', { cost })}</h2>
          <p>{t('podiumText')}</p>
          <Podium
            stars={stars.map((row) => ({ id: row.id, name: row.name, cost: row.cost, href: row.href, art: row.art!, avg: row.full!.avg, n: row.full!.n }))}
          />
        </section>
      ) : null}

      <section className={styles.all} aria-labelledby="tableau-titre">
        <div className={styles.bar}>
          <h2 id="tableau-titre">{t('table', { count: shown.length })}</h2>
          <label className={`${controls.field} ${styles.search}`}>
            <Icon name="search" small />
            <span className="sr-only">{t('filterUnits')}</span>
            <input
              ref={input}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('unitsPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        <p>{t('vsCostText')}</p>
        {beyond ? <Beyond /> : null}
        {shown.length ? (
          <DataTable
            caption={t('champion')}
            head={head}
            columns={columns}
            rows={sortRows(shown, column.value!, way)}
            sort={sort}
            way={way}
            onSort={onSort}
            main="avg"
            second="vsCost"
          />
        ) : (
          <p role="status">{t('none')}</p>
        )}
      </section>
    </div>
  );
}
