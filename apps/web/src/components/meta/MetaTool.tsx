'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { openPalette, PAGE_SEARCH_EVENT } from '@/components/search/SearchButton';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { PageHead } from '@/components/ui/PageHead';
import { writeClipboard } from '@/lib/clipboard';
import { FILTERS, listComps, SORTS, type Sort } from '@/lib/comp-list';
import type { CompRows, CompRowView } from '@/lib/comp-rows';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import type { MapLayout } from '@/lib/meta-map';
import { togglePin, usePins } from '@/lib/pins';
import { useRemembered } from '@/lib/remember';
import { isWide } from '@/lib/screen';
import { CompTable } from './CompTable';
import { MetaMap } from './MetaMap';
import styles from './MetaTool.module.css';

const VIEWS = ['table', 'graph'] as const;
/** Le temps de lire « Code copié » (millisecondes). */
const SAY = 2600;

/**
 * La page Méta : les compos, triées et filtrées, en tableau ou sur un graphique. Filtre, tri et affichage sont retenus
 * d'une visite à l'autre. Au clavier : / cherche, ↑ ↓ changent de compo, Entrée ouvre, C copie le code.
 */
export function MetaTool({
  rows,
  units,
  items,
  maps,
  games,
  patch,
  previous,
}: CompRows & { maps: { wide: MapLayout; phone: MapLayout }; games: number; patch: string; previous: string | null }) {
  const t = useTranslations('metaPage');
  const tc = useTranslations('copy');
  const n = numbers(useLocale());
  const pins = usePins();
  const [query, setQuery] = useState('');
  /** Téléphone : le champ a pris la place du titre. */
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useRemembered('meta-style', FILTERS, 'all');
  const [sort, setSort] = useRemembered('meta-tri', SORTS, 'avg');
  const [flip, setFlip] = useState(false);
  const [view, setView] = useRemembered('meta-vue', VIEWS, 'table');
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);

  const typed = useDeferredValue(query);
  const { list, counts, beyond } = useMemo(
    () => listComps(rows, { filter, sort, flip, query: typed, pins }),
    [rows, filter, sort, flip, typed, pins],
  );

  useEffect(() => {
    const search = () => {
      // Le champ doit être à l'écran avant de recevoir le focus, dans le même appui : sinon l'iPhone n'ouvre pas le clavier.
      flushSync(() => setSearching(true));
      window.scrollTo({ top: 0 });
      input.current?.focus({ preventScroll: true });
    };
    // La loupe de l'en-tête : au téléphone, elle cherche ici. Sur ordinateur, le champ est déjà là, elle ouvre la palette.
    const onSearch = (event: Event) => {
      if (isWide()) return;
      event.preventDefault();
      search();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, dialog, [contenteditable]')) return;
      event.preventDefault();
      search();
    };
    window.addEventListener(PAGE_SEARCH_EVENT, onSearch);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(PAGE_SEARCH_EVENT, onSearch);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), SAY);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async (row: CompRowView) => {
    if (row.code) setCopied({ id: row.id, ok: await writeClipboard(row.code) });
  };
  const sortBy = (key: Sort) => {
    setFlip(key === sort ? !flip : false);
    setSort(key);
  };
  const endSearch = () => {
    setQuery('');
    setSearching(false);
    if (isWide()) input.current?.focus();
    else input.current?.blur();
  };
  const seeAll = () => {
    setQuery('');
    setSearching(false);
    setFilter('all');
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const field = event.target === input.current;
    const here = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-comp]') : null;
    if (field && event.key === 'Escape') {
      event.preventDefault();
      if (query || searching) endSearch();
      else input.current?.blur();
    } else if ((field || here) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[data-comp]')];
      const at = (here ? links.indexOf(here) : -1) + (event.key === 'ArrowDown' ? 1 : -1);
      if (field && at < 0) return;
      event.preventDefault();
      if (at < 0) input.current?.focus();
      else links[at]?.focus();
    } else if (here && event.key.toLowerCase() === 'c') {
      const row = rows.find((x) => x.id === here.dataset.comp);
      if (row) void copy(row);
    }
  };

  const graph = view === 'graph';
  const everything = filter === 'all' && !typed;
  return (
    <section aria-label={t('listLabel')} onKeyDown={onKeyDown} data-searching={searching || undefined} className={styles.tool}>
      <PageHead
        title={t('title')}
        note={
          <>
            <span className={styles.wide}>{t('note', { patch, games: n.count(games) })}</span>
            <span className={styles.phone}>{t('patch', { patch })}</span>
          </>
        }
        className={styles.top}
      >
        <div className={styles.search}>
          <label className={controls.field}>
            <Icon name="search" small />
            <span className="sr-only">{t('searchLabel')}</span>
            <input
              ref={input}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('searchPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query ? null : (
              <kbd className={controls.key} aria-hidden="true">
                /
              </kbd>
            )}
          </label>
          <button type="button" className={styles.close} aria-label={t('searchClose')} data-empty={!query || undefined} onClick={endSearch}>
            <Icon name="close" small />
          </button>
        </div>
      </PageHead>

      <div className={styles.bar}>
        <div role="group" aria-label={t('styleLabel')} className={`${controls.segments} ${styles.filters}`}>
          {FILTERS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {key === 'pins' ? (
                <>
                  <Icon name="pin" small solid={filter === key} />
                  <span className={styles.pins}>{t('filters.pins')}</span>
                </>
              ) : (
                t(`filters.${key}`)
              )}{' '}
              <small className={styles.count} data-pins={(key === 'pins' && counts.pins > 0) || undefined}>
                {counts[key]}
              </small>
            </button>
          ))}
        </div>
        <div role="group" aria-label={t('view')} className={`${controls.segments} ${styles.views}`}>
          {VIEWS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={view === key} onClick={() => setView(key)}>
              <Icon name={key === 'table' ? 'list' : 'map'} small />
              {t(key === 'table' ? 'viewTable' : 'viewGraph')}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.line}>
        <p className={styles.found} role="status">
          {!everything ? (
            t('some', { count: list.length, total: rows.length })
          ) : graph ? (
            t('mapTap')
          ) : (
            <>
              <span>{t('scopeGames', { games: n.count(games) })}</span>
              <span>{t('scopeRank')}</span>
            </>
          )}
        </p>
        {graph ? null : (
          <span className={styles.sort}>
            <span aria-hidden="true">{t(`sortNames.${sort}`)}</span>
            <Icon name="down" small />
            <select
              aria-label={t('sortBy')}
              value={sort}
              onChange={(event) => {
                setFlip(false);
                setSort(event.target.value as Sort);
              }}
            >
              {SORTS.map((key) => (
                <option key={key} value={key}>
                  {t(`sortNames.${key}`)}
                </option>
              ))}
            </select>
          </span>
        )}
        <button type="button" className={styles.view} aria-label={t(graph ? 'toList' : 'toGraph')} onClick={() => setView(graph ? 'table' : 'graph')}>
          <Icon name={graph ? 'list' : 'map'} />
        </button>
      </div>

      {beyond ? <Beyond /> : null}
      {!list.length && !graph ? (
        <div className={styles.none}>
          <p>{t(filter === 'pins' && !typed ? 'noPinned' : 'none')}</p>
          <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={seeAll}>
            {t('clear')}
          </button>
          {typed ? (
            <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={() => openPalette(query)}>
              {t('searchSite')}
            </button>
          ) : null}
        </div>
      ) : graph ? (
        <div className={styles.graph}>
          <MetaMap rows={list} units={units} items={items} maps={maps} previous={previous} />
        </div>
      ) : (
        <CompTable
          rows={list}
          units={units}
          items={items}
          sort={sort}
          flip={flip}
          onSort={sortBy}
          previous={previous}
          label={t('listLabel')}
          actionsOf={(row) => ({
            pinned: pins.includes(row.id),
            onPin: () => togglePin(row.id),
            copied: copied?.id === row.id && copied.ok,
            onCopy: () => void copy(row),
          })}
        />
      )}
      <p role="status" className={styles.said} data-shown={copied ? true : undefined}>
        {copied ? tc(copied.ok ? 'done' : 'failed') : ''}
      </p>
    </section>
  );
}
