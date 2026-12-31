'use client';

import type { ReactNode, RefObject } from 'react';
import { useTranslations } from 'next-intl';
import { SearchHead } from '@/components/search/SearchHead';
import type { PageSearch } from '@/components/search/use-page-search';
import { StatsTabs, type StatsKey } from './StatsTabs';
import styles from './StatsTop.module.css';

const FIELDS = {
  champions: ['filterUnits', 'unitsPlaceholder'],
  items: ['filterItems', 'itemsPlaceholder'],
  traits: ['filterTraits', 'traitsPlaceholder'],
  augments: ['filterAugments', 'augmentsPlaceholder'],
} as const;
/** D'où viennent les chiffres : en entier, et ce que le téléphone en montre. */
export type StatsAbout = { note: string; short: string };

/** Le haut des quatre rubriques : même en-tête, même champ au même endroit, puis les onglets et les filtres (`children`). */
export function StatsTop({
  current,
  about,
  search,
  input,
  children,
}: {
  current: StatsKey;
  about: StatsAbout;
  search: PageSearch;
  input: RefObject<HTMLInputElement | null>;
  children?: ReactNode;
}) {
  const t = useTranslations('statsPage');
  const [label, placeholder] = FIELDS[current];
  return (
    <>
      <SearchHead
        title={
          <>
            {t('head')}
            <span className="sr-only">, {t(`pages.${current}`)}</span>
          </>
        }
        note={about.note}
        short={about.short}
        search={search}
        input={input}
        label={t(label)}
        placeholder={t(placeholder)}
      />
      <div className={styles.bar}>
        <StatsTabs current={current} />
        {children}
      </div>
    </>
  );
}
