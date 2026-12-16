'use client';

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { matchesWords, searchRules, searchWords } from '@/lib/meta-search';
import styles from './MetaSearch.module.css';

/** Valeurs du filtre de style de la page Méta (input[name="style"]), « toutes » mise à part. */
const STYLES = ['level8', 'level9', 'reroll', 'hybrid'] as const;

/** Lignes qui restent : tous les mots, et le style coché. Lu dans la page, sans la modifier. */
function countMatches(words: string[]): number {
  const style = document.querySelector<HTMLInputElement>('input[name="style"]:checked')?.value ?? 'all';
  return [...document.querySelectorAll<HTMLElement>('[data-search]')].filter(
    (row) => (style === 'all' || row.dataset.style === style) && matchesWords(row.dataset.search ?? '', words),
  ).length;
}

/**
 * Recherche de la page Méta : nom, unités et traits de chaque ligne (data-search). Pendant une recherche,
 * le CSS de la page montre aussi les tiers C, D et rares (input[data-meta-search] non vide), et les règles
 * posées ici masquent les autres lignes et les tiers restés vides. Le nombre de compos trouvées est annoncé.
 */
export function MetaSearch() {
  const t = useTranslations('metaPage');
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [count, setCount] = useState(0);
  const words = searchWords(query);

  // Le filtre de style change le nombre de compos trouvées : on recompte à chaque changement.
  useEffect(() => {
    const onChange = (event: Event) => {
      const target = event.target as HTMLInputElement;
      if (target.name === 'style' && input.current) setCount(countMatches(searchWords(input.current.value)));
    };
    document.addEventListener('change', onChange);
    return () => document.removeEventListener('change', onChange);
  }, []);

  const update = (value: string) => {
    setQuery(value);
    setCount(countMatches(searchWords(value)));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && query) {
      event.preventDefault();
      update('');
    }
  };

  return (
    <div className={styles.search} role="search" aria-label={t('searchLabel')}>
      <label className={styles.field}>
        <Icon name="search" className={styles.icon} />
        <span className="sr-only">{t('searchLabel')}</span>
        <input
          ref={input}
          type="search"
          className={styles.input}
          placeholder={t('searchPlaceholder')}
          value={query}
          onChange={(event: ChangeEvent<HTMLInputElement>) => update(event.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          data-meta-search=""
        />
      </label>
      <p role="status" className={styles.count}>
        {words.length ? t('searchCount', { count, query: query.trim() }) : null}
      </p>
      {words.length ? <style>{searchRules(words, STYLES)}</style> : null}
    </div>
  );
}
