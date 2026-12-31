'use client';

import { useDeferredValue, useMemo, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePageSearch } from '@/components/search/use-page-search';
import { Delta } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { Stars } from '@/components/stage/Stars';
import controls from '@/components/ui/controls.module.css';
import { numbers } from '@/lib/format';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import { THIN, type Part, type UnitRow } from '@/lib/stat-rows';
import { Mean, RowLink, type Column } from './DataTable';
import styles from './Filters.module.css';
import { StatsList } from './StatsList';
import { StatsTop, type StatsAbout } from './StatsTop';
import { useColumns } from './use-columns';

const COSTS = ['all', '1', '2', '3', '4', '5', '7'] as const;

/** Les champions, comparés à ceux du même coût : un champion cher finit toujours mieux. */
export function ChampionTable({ rows, about, previous }: { rows: UnitRow[]; about: StatsAbout; previous: string | null }) {
  const t = useTranslations('statsPage');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const [cost, setCost] = useRemembered('stats-cost', COSTS, 'all');
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const query = normalizeSearch(useDeferredValue(search.query));
  const found = useMemo(() => findRows(rows, query, (row) => cost === 'all' || row.cost === Number(cost)), [rows, cost, query]);

  const { named, under, avg, top4, win, places } = useColumns<UnitRow>(previous);
  /** Une partie de ses plateaux : leur place moyenne, et combien ils sont. */
  const part = (title: Pick<Column<UnitRow>, 'key' | 'label' | 'name' | 'hint'>, of: (row: UnitRow) => Part | null): Column<UnitRow> => ({
    ...title,
    value: (row) => of(row)?.avg ?? null,
    cell: (row) => {
      const own = of(row);
      return own ? <Mean value={n.place(own.avg)} share={n.percent(own.share)} thin={own.n < THIN} /> : <Mean value="–" thin />;
    },
    under: (row) => {
      const own = of(row);
      return own ? t('ofTime', { share: n.percent(own.share) }) : null;
    },
  });
  const stars = (count: 1 | 2 | 3) =>
    part({ key: `s${count}`, label: <Stars count={count} />, name: t(`sorts.s${count}`), hint: t(`hints.s${count}`) }, (row) => row.stars[count - 1]);

  return (
    <section>
      <StatsTop current="champions" about={about} search={search} input={input}>
        <fieldset className={`${controls.chips} ${styles.costs}`}>
          <legend className="sr-only">{t('costLabel')}</legend>
          {COSTS.map((key) => (
            <label key={key} className={controls.chip}>
              <input type="radio" name="cost" value={key} checked={cost === key} onChange={() => setCost(key)} />
              {key === 'all' ? (
                tu('all')
              ) : (
                <>
                  <span className={styles.cost} data-cost={key} aria-hidden="true" />
                  {key}
                  <span className="sr-only"> {t('gold')}</span>
                </>
              )}
            </label>
          ))}
        </fieldset>
      </StatsTop>
      <StatsList
        name="stats-units"
        caption={t('champion')}
        count={t('unitCount', { count: found.rows.length })}
        found={found}
        head={{
          key: 'name',
          label: null,
          name: t('sorts.name'),
          value: (row) => row.name,
          cell: (row) => (
            <RowLink to={`unit:${row.id}`} href={row.href} picture={<Portrait unit={row} named={false} />} name={row.name}>
              <span>{row.traits}</span>
            </RowLink>
          ),
        }}
        columns={[
          { ...named('vsCost'), value: (row) => row.vsCost, cell: (row) => <Delta value={row.vsCost} sure={row.sure} />, under },
          avg,
          stars(1),
          stars(2),
          stars(3),
          part(named('full'), (row) => row.full),
          top4,
          win,
          { ...named('pick'), value: (row) => row.pick, first: 'down', cell: (row) => n.percent(row.pick), under },
          places,
        ]}
        initial="vsCost"
      />
    </section>
  );
}
