'use client';

import { useDeferredValue, useMemo, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePageSearch } from '@/components/search/use-page-search';
import { Delta } from '@/components/stage/Avg';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import controls from '@/components/ui/controls.module.css';
import { numbers } from '@/lib/format';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import type { ItemRow } from '@/lib/stat-rows';
import { Mean, RowLink } from './DataTable';
import filters from './Filters.module.css';
import styles from './ItemTable.module.css';
import { StatsList } from './StatsList';
import { StatsTop, type StatsAbout } from './StatsTop';
import { useColumns } from './use-columns';

const KINDS = ['standard', 'emblem', 'artifact', 'radiant', 'other'] as const;

/** Les objets, rangés par ce qu'ils apportent à leur porteur. On ne compare que des objets de même famille. */
export function ItemTable({ rows, about, previous }: { rows: ItemRow[]; about: StatsAbout; previous: string | null }) {
  const t = useTranslations('statsPage');
  const n = numbers(useLocale());
  const [kind, setKind] = useRemembered('stats-kind', KINDS, 'standard');
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const query = normalizeSearch(useDeferredValue(search.query));
  const found = useMemo(() => findRows(rows, query, (row) => row.kind === kind), [rows, kind, query]);
  const count = found.rows.length;
  const { named, under, avg, top4, win, places } = useColumns<ItemRow>(previous);

  return (
    <section>
      <StatsTop current="items" about={about} search={search} input={input}>
        <div className={filters.slide}>
          <fieldset className={controls.chips}>
            <legend className="sr-only">{t('kindLabel')}</legend>
            {KINDS.map((key) => (
              <label key={key} className={controls.chip}>
                <input type="radio" name="kind" value={key} checked={kind === key} onChange={() => setKind(key)} />
                {t(`kinds.${key}`)}
              </label>
            ))}
          </fieldset>
        </div>
      </StatsTop>
      <StatsList
        name="stats-items"
        caption={t('item')}
        count={found.beyond ? t('itemsFound', { count }) : t('itemCount', { count, kind })}
        found={found}
        head={{
          key: 'name',
          label: null,
          name: t('sorts.name'),
          value: (row) => row.name,
          cell: (row) => (
            <RowLink to={`item:${row.id}`} href={row.href} picture={<ItemIcon item={row} size="lg" named={false} />} name={row.name} line>
              {row.recipe.length ? (
                <span className={styles.recipe}>
                  {row.recipe.map((component, i) => (
                    <img key={i} src={component.icon} alt={component.name} width={32} height={32} loading="lazy" decoding="async" />
                  ))}
                </span>
              ) : null}
            </RowLink>
          ),
        }}
        columns={[
          {
            ...named('delta'),
            value: (row) => row.delta,
            cell: (row) => (row.delta === null ? <Mean value="–" thin /> : <Delta value={row.delta} sure={row.sure} />),
            under,
          },
          avg,
          top4,
          win,
          { ...named('perGame'), value: (row) => row.perGame, first: 'down', cell: (row) => n.short(row.perGame), under },
          {
            key: 'holders',
            label: t('columns.holders'),
            name: t('columns.holders'),
            hint: t('hints.holders'),
            fit: true,
            cell: (row) => (
              <span className={styles.holders}>
                {row.holders.map((holder) => (
                  <span key={holder.unit.id}>
                    <Portrait unit={holder.unit} size="xs" />
                    {n.signed(holder.delta)}
                  </span>
                ))}
              </span>
            ),
          },
          places,
        ]}
        initial="delta"
      />
    </section>
  );
}
