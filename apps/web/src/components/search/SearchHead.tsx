'use client';

import type { ReactNode, RefObject } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { PageHead } from '@/components/ui/PageHead';
import styles from './SearchHead.module.css';
import type { PageSearch } from './use-page-search';

/**
 * L'en-tête d'une page où l'on cherche : son nom, une précision (`short` au téléphone), et le champ, toujours au même
 * endroit. Au téléphone, la loupe de l'en-tête du site le fait glisser à la place du titre.
 */
export function SearchHead({
  title,
  note,
  short,
  search,
  input,
  label,
  placeholder,
}: {
  title: ReactNode;
  note: string;
  short: string;
  search: PageSearch;
  input: RefObject<HTMLInputElement | null>;
  label: string;
  placeholder: string;
}) {
  const t = useTranslations('ui');
  return (
    <div className={styles.box} data-searching={search.open || undefined}>
      <PageHead
        title={title}
        note={
          <>
            <span className={styles.wide}>{note}</span>
            <span className={styles.phone}>{short}</span>
          </>
        }
        className={styles.top}
      >
        <div className={styles.search}>
          <label className={controls.field}>
            <Icon name="search" small />
            <span className="sr-only">{label}</span>
            <input
              ref={input}
              type="search"
              value={search.query}
              onChange={(event) => search.setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return;
                event.preventDefault();
                search.escape();
              }}
              placeholder={placeholder}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {search.query ? null : (
              <kbd className={controls.key} aria-hidden="true">
                /
              </kbd>
            )}
          </label>
          <button type="button" className={styles.close} aria-label={t('searchClose')} data-empty={!search.query || undefined} onClick={search.close}>
            <Icon name="close" small />
          </button>
        </div>
      </PageHead>
    </div>
  );
}
