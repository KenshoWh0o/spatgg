'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import type { AugmentRow, Gift } from '@/lib/augments';
import { useEarlyInput } from '@/lib/early-input';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import { AugmentList } from './AugmentList';
import styles from './AugmentLibrary.module.css';
import shared from './StatTables.module.css';

const TIERS = ['all', 'silver', 'gold', 'prismatic'] as const;
const GIVES = ['all', 'gold', 'items', 'champions', 'combat'] as const satisfies readonly ('all' | Gift)[];
/** Du plus rare au plus courant ; ceux du prochain patch n'ont pas encore de rang. */
const ORDER = ['prismatic', 'gold', 'silver', null] as const;

/** Reprend la recherche de l'adresse (?q=…) : la palette du site y mène. */
export function AugmentLibraryFromUrl({ rows }: { rows: AugmentRow[] }) {
  const q = useSearchParams().get('q') ?? '';
  return <AugmentLibrary key={q} rows={rows} q={q} />;
}

/** Tous les augments, par rang : on les cherche par leur nom, ou par ce dont on a besoin. */
export function AugmentLibrary({ rows, q = '' }: { rows: AugmentRow[]; q?: string }) {
  const t = useTranslations('statsPage');
  const [tier, setTier] = useRemembered('stats-augment-rang', TIERS, 'all');
  const [gives, setGives] = useRemembered('stats-augment-don', GIVES, 'all');
  const [query, setQuery] = useState(q);
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);
  const search = normalizeSearch(useDeferredValue(query));

  const { groups, beyond } = useMemo(() => {
    const found = findRows(rows, search, (row) => (tier === 'all' || row.tier === tier) && (gives === 'all' || row.gives.includes(gives)));
    return {
      groups: ORDER.map((key) => ({ key: key ?? ('next' as const), list: found.rows.filter((row) => row.tier === key) })).filter((g) => g.list.length),
      beyond: found.beyond,
    };
  }, [rows, search, tier, gives]);

  return (
    <div className={shared.page}>
      <div className={styles.filters}>
        <label className={`${controls.field} ${styles.search}`}>
          <Icon name="search" small />
          <span className="sr-only">{t('filterAugments')}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('augmentsPlaceholder')}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <fieldset className={controls.chips}>
          <legend className="sr-only">{t('tierLabel')}</legend>
          {TIERS.map((key) => (
            <label key={key} className={controls.chip}>
              <input type="radio" name="tier" value={key} checked={tier === key} onChange={() => setTier(key)} />
              {t(`tiers.${key}`)}
            </label>
          ))}
        </fieldset>
        <fieldset className={controls.chips}>
          <legend className="sr-only">{t('needLabel')}</legend>
          {GIVES.map((key) => (
            <label key={key} className={controls.chip}>
              <input type="radio" name="gives" value={key} checked={gives === key} onChange={() => setGives(key)} />
              {t(`needs.${key}`)}
            </label>
          ))}
        </fieldset>
      </div>

      {beyond ? <Beyond /> : null}
      {groups.length ? (
        groups.map((group) => (
          <section key={group.key} className={styles.group} data-tier={group.key} aria-labelledby={`rang-${group.key}`}>
            <h2 id={`rang-${group.key}`}>
              {t(`tierTitles.${group.key}`)} <span>{group.list.length}</span>
            </h2>
            <AugmentList rows={group.list} />
          </section>
        ))
      ) : (
        <p role="status">{t('none')}</p>
      )}
    </div>
  );
}
