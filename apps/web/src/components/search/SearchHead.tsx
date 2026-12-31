'use client';

import type { ReactNode, RefObject } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { PageHead } from '@/components/ui/PageHead';
import styles from './SearchHead.module.css';
import type { PageSearch } from './use-page-search';

/** Le champ d'une page ; `onEnter` : ce que fait la touche Entrée. */
export type SearchField = {
  search: PageSearch;
  input: RefObject<HTMLInputElement | null>;
  label: string;
  placeholder: string;
  onEnter?: () => void;
};

/**
 * L'en-tête d'une page où l'on cherche : son nom, ce qui le complète (`beside`), une précision (`short` au téléphone, ou
 * rien), ses commandes (`children`), et le champ, toujours au même endroit. Au téléphone, la loupe de l'en-tête du site le
 * fait glisser à la place de tout le reste. Sans champ, le reste ne bouge pas.
 */
export function SearchHead({
  title,
  beside,
  note,
  short,
  children,
  field,
}: {
  title: ReactNode;
  beside?: ReactNode;
  note: string;
  short?: string;
  children?: ReactNode;
  field?: SearchField;
}) {
  return (
    <div className={styles.box} data-searching={field?.search.open || undefined}>
      <PageHead
        title={title}
        beside={beside ? <div className={styles.beside}>{beside}</div> : null}
        note={
          <>
            <span className={styles.wide}>{note}</span>
            {short ? <span className={styles.phone}>{short}</span> : null}
          </>
        }
        className={[styles.top, short ? '' : styles.bare, beside ? styles.level : ''].filter(Boolean).join(' ')}
      >
        {children ? <div className={styles.more}>{children}</div> : null}
        {field ? <Field {...field} /> : null}
      </PageHead>
    </div>
  );
}

function Field({ search, input, label, placeholder, onEnter }: SearchField) {
  const t = useTranslations('ui');
  return (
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
            if (event.key === 'Enter') onEnter?.();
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
  );
}
