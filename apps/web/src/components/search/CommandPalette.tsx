'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon, type IconName } from '@/components/icons/Icon';
import { useRouter } from '@/i18n/navigation';
import { loadClientGame } from '@/lib/game-loader';
import { searchEntries, type SearchEntry } from '@/lib/search';
import { SEARCH_EVENT } from './SearchButton';
import styles from './CommandPalette.module.css';

type Data = { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; entries: SearchEntry[] };

/**
 * Palette de recherche globale : compos, champions, traits, objets et pages. S'ouvre avec Ctrl+K (⌘K
 * sur Mac), même depuis un champ, ou par le bouton Rechercher de l'en-tête. ↑ ↓ choisissent, Entrée
 * ouvre, Échap ferme et rend le focus à l'élément d'avant. Les données se chargent à la première ouverture.
 */
export function CommandPalette() {
  const t = useTranslations('search');
  const locale = useLocale();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [data, setData] = useState<Data>({ status: 'idle' });
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();

  const results = useMemo(
    () => (data.status === 'ready' ? searchEntries(data.entries, query) : []),
    [data, query],
  );

  const load = useCallback(() => {
    setData({ status: 'loading' });
    loadClientGame(locale).then(
      (game) => setData({ status: 'ready', entries: game.search }),
      () => setData({ status: 'error' }),
    );
  }, [locale]);

  const open = useCallback(() => {
    const box = dialog.current;
    if (!box) return;
    if (!box.open) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      box.showModal();
    }
    input.current?.focus();
    input.current?.select();
    if (data.status === 'idle' || data.status === 'error') load();
  }, [data.status, load]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(SEARCH_EVENT, open);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(SEARCH_EVENT, open);
    };
  }, [open]);

  const close = () => dialog.current?.close();

  const go = (entry: SearchEntry) => {
    close();
    const url = new URL(entry.href, window.location.origin);
    const params = Object.fromEntries(url.searchParams);
    router.push(Object.keys(params).length ? { pathname: url.pathname, query: params } : url.pathname);
  };

  const move = (next: number) => {
    if (!results.length) return;
    const index = (next + results.length) % results.length;
    setActive(index);
    document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') move(active + 1);
    else if (event.key === 'ArrowUp') move(active - 1);
    else if (event.key === 'Enter' && results[active]) go(results[active]);
    else return;
    event.preventDefault();
  };

  const blank = !query.trim();

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={t('title')}
      onClose={() => {
        setQuery('');
        setActive(0);
        previousFocus.current?.focus();
      }}
      // Un clic sur le fond (hors du panneau) ferme la palette.
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className={styles.panel}>
        <div className={styles.field}>
          <Icon name="search" className={styles.fieldIcon} />
          <input
            ref={input}
            className={styles.input}
            role="combobox"
            aria-label={t('label')}
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
            placeholder={t('placeholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          <button type="button" className={styles.close} onClick={close} aria-label={t('close')}>
            <Icon name="close" />
          </button>
        </div>

        <div className={styles.body}>
          {data.status === 'loading' ? (
            <p className={styles.status} role="status">
              {t('loading')}
            </p>
          ) : null}
          {data.status === 'error' ? (
            <div className={styles.status} role="alert">
              <p>{t('error')}</p>
              <button type="button" className={styles.retry} onClick={load}>
                {t('retry')}
              </button>
            </div>
          ) : null}
          {data.status === 'ready' && !results.length ? (
            <p className={styles.status} role="status">
              {t('empty', { query: query.trim() })}
            </p>
          ) : null}
          {blank && results.length ? (
            <p className={styles.heading} aria-hidden="true">
              {t('suggestions')}
            </p>
          ) : null}
          <ul id={listId} role="listbox" aria-label={t('label')} className={styles.list}>
            {results.map((entry, index) => (
              <li
                key={`${index}-${entry.href}`}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className={styles.option}
                onMouseMove={() => index !== active && setActive(index)}
                onClick={() => go(entry)}
              >
                {entry.kind === 'page' ? (
                  <span className={styles.glyph}>
                    <Icon name={entry.icon as IconName} />
                  </span>
                ) : entry.icon ? (
                  <img src={entry.icon} alt="" className={styles.image} loading="lazy" decoding="async" />
                ) : (
                  <span className={styles.glyph} />
                )}
                <span className={styles.text}>
                  <span className={styles.label}>{entry.label}</span>
                  <span className={styles.sub}>{entry.sub}</span>
                </span>
                <span className={styles.kind}>{t(`kindLabels.${entry.kind}`)}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className={styles.hint} aria-hidden="true">
          {t('hint')}
        </p>
      </div>
    </dialog>
  );
}
