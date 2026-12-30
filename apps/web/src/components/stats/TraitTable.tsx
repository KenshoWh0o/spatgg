'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Avg } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import { useRemembered } from '@/lib/remember';
import { normalizeSearch } from '@/lib/search';
import { bestStep, isTrap, sortRows, type TraitRow } from '@/lib/stat-rows';
import shared from './StatTables.module.css';
import styles from './TraitTable.module.css';

const SORTS = ['best', 'pick', 'name'] as const;
/** Moins de plateaux que ça : le chiffre reste, sans couleur. */
const THIN = 60;

/** Un trait par ligne, et ce que vaut chacun de ses paliers : on voit où il prend, et où il ne faut pas s'arrêter. */
export function TraitTable({ rows }: { rows: TraitRow[] }) {
  const t = useTranslations('statsPage');
  const n = numbers(useLocale());
  const [sort, setSort] = useRemembered('stats-traits-tri', SORTS, 'best');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);
  const search = normalizeSearch(useDeferredValue(query));

  const [several, single] = useMemo(() => {
    const words = search.split(' ').filter(Boolean);
    const found = rows.filter((row) => words.every((word) => row.keys.includes(word)));
    const value = { best: (r: TraitRow) => bestStep(r.steps)?.avg ?? null, pick: (r: TraitRow) => r.pick, name: (r: TraitRow) => r.name }[sort];
    const sorted = sortRows(found, value, sort === 'pick' ? 'down' : 'up');
    return [sorted.filter((r) => !r.unique), sorted.filter((r) => r.unique)];
  }, [rows, search, sort]);

  return (
    <div className={shared.page}>
      <section className={shared.all} aria-labelledby="tableau-titre">
        <div className={shared.bar}>
          <fieldset className={controls.chips}>
            <legend className="sr-only">{t('sortBy')}</legend>
            {SORTS.map((key) => (
              <label key={key} className={controls.chip}>
                <input type="radio" name="sort" value={key} checked={sort === key} onChange={() => setSort(key)} />
                {t(`traitSorts.${key}`)}
              </label>
            ))}
          </fieldset>
          <label className={`${controls.field} ${shared.search}`}>
            <Icon name="search" small />
            <span className="sr-only">{t('filterTraits')}</span>
            <input
              ref={input}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('traitsPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        <h2 id="tableau-titre">{t('traitsTitle')}</h2>
        <p>{t('traitsText')}</p>
        {several.length ? (
          <ul className={styles.traits}>
            {several.map((row) => {
              const best = bestStep(row.steps);
              return (
                <li key={row.id}>
                  <Link href={row.href} prefetch={false} className={styles.name}>
                    <TraitMark trait={row} style={best?.style ?? 1} size="lg" named={false} />
                    <span className={shared.label}>
                      <b>{row.name}</b>
                      <small>{t('activeIn', { share: n.percent(row.pick) })}</small>
                    </span>
                  </Link>
                  <ol className={styles.steps}>
                    {row.steps.map((step, i) => (
                      <li key={step.min} data-best={step === best || undefined}>
                        <TraitMark trait={row} style={step.style} count={step.min} named={false} tip={false} />
                        {step.avg === null ? <span className={shared.none}>–</span> : <Avg value={step.avg} thin={step.n < THIN} />}
                        <small>{n.percent(step.share)}</small>
                        {isTrap(row.steps, i) ? <span className={styles.trap}>{t('trap')}</span> : null}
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
        ) : null}
        {several.length || single.length ? null : <p role="status">{t('none')}</p>}
      </section>

      {single.length ? (
        <section className={shared.all} aria-labelledby="uniques-titre">
          <h2 id="uniques-titre">{t('uniqueTitle')}</h2>
          <p>{t('uniqueText')}</p>
          <ul className={styles.uniques}>
            {single.map((row) => (
              <li key={row.id}>
                <Link href={row.href} prefetch={false}>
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
  );
}
