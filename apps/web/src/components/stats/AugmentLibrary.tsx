'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { usePageSearch } from '@/components/search/use-page-search';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { Menu } from '@/components/ui/Menu';
import type { AugmentRow, Gift } from '@/lib/augments';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import styles from './AugmentLibrary.module.css';
import { AugmentList } from './AugmentList';
import filters from './Filters.module.css';
import { StatsTop, type StatsAbout } from './StatsTop';

const TIERS = ['all', 'silver', 'gold', 'prismatic'] as const;
const GIVES = ['all', 'gold', 'items', 'champions', 'combat'] as const satisfies readonly ('all' | Gift)[];
/** Du plus rare au plus courant ; ceux du prochain patch n'ont pas encore de rang. */
const ORDER = ['prismatic', 'gold', 'silver', null] as const;
/** Combien on en montre par rang, avant « Voir les autres ». La recherche et les filtres portent toujours sur tous. */
const FIRST = 24;

type Props = { rows: AugmentRow[]; about: StatsAbout };

/** Reprend la recherche de l'adresse (?q=…) : la palette du site y mène. */
export function AugmentLibraryFromUrl(props: Props) {
  const q = useSearchParams().get('q') ?? '';
  return <AugmentLibrary key={q} {...props} q={q} />;
}

/** Tous les augments, par rang : on les cherche par leur nom, ou par ce dont on a besoin. */
export function AugmentLibrary({ rows, about, q = '' }: Props & { q?: string }) {
  const t = useTranslations('statsPage');
  const [tier, setTier] = useRemembered('stats-augment-rang', TIERS, 'all');
  const [gives, setGives] = useRemembered('stats-augment-don', GIVES, 'all');
  const [whole, setWhole] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input, q);
  const query = normalizeSearch(useDeferredValue(search.query));

  const { groups, beyond } = useMemo(() => {
    const found = findRows(rows, query, (row) => (tier === 'all' || row.tier === tier) && (gives === 'all' || row.gives.includes(gives)));
    return {
      groups: ORDER.map((key) => ({ key: key ?? ('next' as const), list: found.rows.filter((row) => row.tier === key) })).filter((g) => g.list.length),
      beyond: found.beyond,
    };
  }, [rows, query, tier, gives]);

  return (
    <section>
      <StatsTop current="augments" about={about} search={search} input={input}>
        <div className={filters.slide}>
          <Menu label={t('tierLabel')} value={tier} options={TIERS.map((key) => ({ value: key, label: t(`tiers.${key}`) }))} onPick={setTier} />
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
      </StatsTop>

      <div className={styles.groups}>
        {beyond ? <Beyond /> : null}
        {groups.length ? (
          groups.map(({ key, list }) => {
            const rest = whole.includes(key) ? 0 : Math.max(0, list.length - FIRST);
            return (
              <section key={key} aria-labelledby={`rang-${key}`}>
                <h2 id={`rang-${key}`} className={styles.title} data-columns="">
                  {t(`tierTitles.${key}`)} <span>{list.length}</span>
                </h2>
                <AugmentList rows={rest ? list.slice(0, FIRST) : list} />
                {rest ? (
                  <button
                    type="button"
                    className={`${controls.button} ${styles.more}`}
                    onClick={(event) => {
                      const { parentElement: group } = event.currentTarget;
                      flushSync(() => setWhole([...whole, key]));
                      // Le bouton s'en va : au clavier, on continue sur le premier des nouveaux.
                      const next = group!.querySelectorAll<HTMLElement>('[data-row]')[FIRST]!;
                      next.tabIndex = -1;
                      next.focus({ preventScroll: true });
                    }}
                  >
                    {t('more', { count: rest })}
                  </button>
                ) : null}
              </section>
            );
          })
        ) : (
          <p role="status" className={styles.none}>
            {t('none')}
          </p>
        )}
      </div>
    </section>
  );
}
