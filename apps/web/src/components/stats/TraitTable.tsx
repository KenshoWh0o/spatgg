'use client';

import { useDeferredValue, useMemo, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Arrival } from '@/components/meta/Arrival';
import { usePageSearch } from '@/components/search/use-page-search';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { StepMark } from '@/components/stage/StepMark';
import { TraitMark } from '@/components/stage/TraitMark';
import { Menu } from '@/components/ui/Menu';
import { SortButton } from '@/components/ui/SortButton';
import { Link } from '@/i18n/navigation';
import { leaveList } from '@/lib/come-back';
import { numbers } from '@/lib/format';
import { hasWords, normalizeSearch, wordsOf } from '@/lib/search';
import { bestStep, isTrap, sortRows, THIN_STEP, type TraitRow } from '@/lib/stat-rows';
import { StatsTop, type StatsAbout } from './StatsTop';
import styles from './TraitTable.module.css';
import { useSort } from './use-sort';

const SORTS = [
  { key: 'best', value: (row: TraitRow) => bestStep(row.steps)?.avg ?? null },
  { key: 'pick', value: (row: TraitRow) => row.pick, first: 'down' },
  { key: 'name', value: (row: TraitRow) => row.name },
] as const;

/** Un trait par ligne, et ce que vaut chacun de ses paliers : on voit où il prend, et où il ne faut pas s'arrêter. */
export function TraitTable({ rows, about }: { rows: TraitRow[]; about: StatsAbout }) {
  const t = useTranslations('statsPage');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const { sort, way, flip, onSort } = useSort('stats-traits', [...SORTS], 'best');
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const query = normalizeSearch(useDeferredValue(search.query));

  const [several, single] = useMemo(() => {
    const words = wordsOf(query);
    const found = rows.filter((row) => hasWords(row.keys, words));
    const { value } = SORTS.find((x) => x.key === sort)!;
    return [sortRows(found.filter((r) => !r.unique), value, way), sortRows(found.filter((r) => r.unique), (r) => r.name, 'up')];
  }, [rows, query, sort, way]);
  const title = (key: 'name' | 'pick' | 'best', text: string, legend?: string) => (
    <span className={styles[key]}>
      <SortButton on={sort === key} flip={flip} hint={key === 'name' ? undefined : t(`hints.${key}`)} onClick={() => onSort(key)}>
        {key === 'name' ? <span className="sr-only">{t('sorts.name')}, </span> : null}
        {text}
      </SortButton>
      {legend ? <span className={styles.legend}>{legend}</span> : null}
    </span>
  );
  const count = t('traitCount', { count: several.length });

  return (
    <section>
      <StatsTop current="traits" about={about} search={search} input={input} />
      <div
        className={styles.list}
        onClickCapture={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) leaveList();
        }}
      >
        <Arrival link="data-element" />
        {several.length ? (
          <>
            <div className={styles.head} data-columns="">
              {title('name', count)}
              {title('pick', t('columns.pick'))}
              {title('best', t('sorts.best'), t('stepsLegend'))}
              <span className={styles.units}>{t('columns.units')}</span>
              <span className={styles.count}>{count}</span>
              <Menu
                label={tu('sortBy')}
                value={sort}
                options={SORTS.map(({ key }) => ({ value: key as string, label: t(`sorts.${key}`) }))}
                onPick={onSort}
                className={styles.menu}
              />
            </div>
            <ul className={styles.rows}>
              {several.map((row) => {
                const best = bestStep(row.steps);
                return (
                  <li key={row.id} className={styles.row} data-row="">
                    <Link href={row.href} prefetch={false} className={styles.link} data-element={`trait:${row.id}`}>
                      <TraitMark trait={row} style={best?.style ?? 1} size="lg" named={false} />
                      <b>{row.name}</b>
                      <small>{t('activeIn', { share: n.percent(row.pick) })}</small>
                    </Link>
                    <span className={styles.pick} aria-hidden="true">
                      {n.percent(row.pick)}
                    </span>
                    <ol className={styles.steps}>
                      {row.steps.map((step, i) => (
                        <li key={step.min} data-step="" data-best={step === best || undefined}>
                          <StepMark count={step.min} style={step.style} />
                          <span className={styles.place} data-thin={step.n < THIN_STEP || undefined}>
                            {step.avg === null ? '–' : n.place(step.avg)}
                          </span>
                          <small>
                            {n.percent(step.share)}
                            {isTrap(row.steps, i) ? <b>{t('trap')}</b> : null}
                          </small>
                          {step === best ? <span className="sr-only">{t('bestStep')}</span> : null}
                        </li>
                      ))}
                    </ol>
                    <span className={styles.units}>
                      {row.units.map((unit) => (
                        <Portrait key={unit.id} unit={unit} size="xs" />
                      ))}
                      {row.emblem ? <ItemIcon item={row.emblem} size="sm" /> : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
        {several.length || single.length ? null : (
          <p role="status" className={styles.none}>
            {t('none')}
          </p>
        )}

        {single.length ? (
          <section className={styles.single} aria-labelledby="uniques-titre">
            <h2 id="uniques-titre">{t('uniqueTitle')}</h2>
            <p>{t('uniqueText')}</p>
            <ul>
              {single.map((row) => (
                <li key={row.id}>
                  <Link href={row.href} prefetch={false} data-element={`trait:${row.id}`}>
                    <TraitMark trait={row} style={3} named={false} />
                    <span>{row.name}</span>
                    {row.units.map((unit) => (
                      <Portrait key={unit.id} unit={unit} size="xs" />
                    ))}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </section>
  );
}
