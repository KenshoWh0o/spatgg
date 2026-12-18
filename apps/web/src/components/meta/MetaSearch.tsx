'use client';

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { META_ROWS_EVENT, META_SEARCH_EVENT } from '@/lib/meta-events';
import { matchesWords, searchRules, searchWords } from '@/lib/meta-search';
import styles from './MetaSearch.module.css';

/** Valeurs du filtre de style de la page Méta (input[name="style"]), « toutes » mise à part. */
const STYLES = ['level8', 'level9', 'reroll', 'hybrid'] as const;

/**
 * Lignes qui restent : tous les mots, et le style coché. Lu dans la page, sans la modifier. null tant que les
 * tiers bas, chargés à la demande (LowTiers), ne sont pas dans la page : le compte serait faux.
 */
function countMatches(words: string[]): number | null {
  if (document.querySelector('[data-low-tiers]:not([data-state="shown"])')) return null;
  const style = document.querySelector<HTMLInputElement>('input[name="style"]:checked')?.value ?? 'all';
  return [...document.querySelectorAll<HTMLElement>('[data-search]')].filter(
    (row) => (style === 'all' || row.dataset.style === style) && matchesWords(row.dataset.search ?? '', words),
  ).length;
}

/**
 * Recherche de la page Méta : nom, unités et traits de chaque ligne (data-search). Pendant une recherche,
 * le CSS de la page montre aussi les tiers C, D et rares (input[data-meta-search] non vide), et les règles
 * posées ici masquent les autres lignes et les tiers restés vides. Le nombre de compos trouvées est annoncé.
 * Chaque saisie est envoyée à LowTiers (META_SEARCH_EVENT), qui charge les tiers bas s'ils manquent ; quand
 * ils arrivent (META_ROWS_EVENT), on recompte.
 */
export function MetaSearch() {
  const t = useTranslations('metaPage');
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const words = searchWords(query);

  // Le filtre de style et l'arrivée des tiers bas changent le nombre de compos trouvées : on recompte.
  useEffect(() => {
    const recount = () => {
      if (input.current) setCount(countMatches(searchWords(input.current.value)));
    };
    const onChange = (event: Event) => {
      if ((event.target as HTMLInputElement).name === 'style') recount();
    };
    document.addEventListener('change', onChange);
    document.addEventListener(META_ROWS_EVENT, recount);
    // Texte tapé avant que la page soit prête : React le garde dans le champ, pas dans l'état. On l'applique.
    const typed = input.current?.value ?? '';
    if (typed) {
      setQuery(typed);
      document.dispatchEvent(new CustomEvent(META_SEARCH_EVENT, { detail: typed }));
      setCount(countMatches(searchWords(typed)));
    }
    return () => {
      document.removeEventListener('change', onChange);
      document.removeEventListener(META_ROWS_EVENT, recount);
    };
  }, []);

  const update = (value: string) => {
    setQuery(value);
    // D'abord LowTiers (il marque les tiers bas en chargement), puis le compte.
    document.dispatchEvent(new CustomEvent(META_SEARCH_EVENT, { detail: value }));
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
        {words.length && count !== null ? t('searchCount', { count, query: query.trim() }) : null}
      </p>
      {words.length ? <style>{searchRules(words, STYLES)}</style> : null}
    </div>
  );
}
