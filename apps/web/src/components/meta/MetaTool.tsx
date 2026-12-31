'use client';

import { Suspense, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { openPalette, PAGE_SEARCH_EVENT } from '@/components/search/SearchButton';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { PageHead } from '@/components/ui/PageHead';
import { useCopy } from '@/components/ui/use-copy';
import { leaveList } from '@/lib/come-back';
import { FILTERS, leaveTrail, listComps, SORTS, type Sort } from '@/lib/comp-list';
import type { CompRows, CompRowView } from '@/lib/comp-rows';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import { countAll, rankWith, type Have } from '@/lib/have';
import { isFree, useKeys } from '@/lib/keys';
import type { MapLayout } from '@/lib/meta-map';
import { togglePin, usePins } from '@/lib/pins';
import { useRemembered } from '@/lib/remember';
import { isWide } from '@/lib/screen';
import { Arrival } from './Arrival';
import { CompTable } from './CompTable';
import { HAND_PANEL, HandAddress, HandButton } from './Hand';
import { HandPanel } from './HandPanel';
import { MetaMap } from './MetaMap';
import styles from './MetaTool.module.css';
import { useHand, type Parts } from './use-hand';

const VIEWS = ['table', 'graph'] as const;
/** Le temps de voir que le code est copié (millisecondes). */
const DONE = 2600;

/**
 * La page Méta : les compos, triées et filtrées, en tableau ou sur un graphique. Filtre, tri et affichage sont retenus
 * d'une visite à l'autre. « Mes objets » reclasse la liste avec ce qu'on a en main (voir use-hand et HandPanel).
 * Au clavier : / cherche, ↑ ↓ changent de compo, Entrée ouvre, C copie le code.
 */
export function MetaTool({
  rows,
  units,
  items,
  maps,
  games,
  patch,
  previous,
  parts,
}: CompRows & { maps: { wide: MapLayout; phone: MapLayout }; games: number; patch: string; previous: string | null; parts: Parts }) {
  const t = useTranslations('metaPage');
  const copyCode = useCopy();
  const n = numbers(useLocale());
  const pins = usePins();
  const [query, setQuery] = useState('');
  /** Téléphone : le champ a pris la place du titre. */
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useRemembered('meta-style', FILTERS, 'all');
  const [sort, setSort] = useRemembered('meta-tri', SORTS, 'avg');
  const [flip, setFlip] = useState(false);
  const [view, setView] = useRemembered('meta-vue', VIEWS, 'table');
  const [copied, setCopied] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEarlyInput(input, query, setQuery);
  const start = useRef<HTMLDivElement>(null);
  const hand = useHand(parts, start);
  const opener = useRef<HTMLButtonElement>(null);
  /** Vrai quand on a choisi de trier par un chiffre, des objets en main. */
  const [byFigure, setByFigure] = useState(false);

  const typed = useDeferredValue(query);
  const held = countAll(hand.have);
  const byHand = held > 0 && !byFigure;
  const { list, counts, beyond } = useMemo(
    () => listComps(rows, { filter, sort: byHand ? 'avg' : sort, flip: !byHand && flip, query: typed, pins }),
    [rows, filter, sort, flip, typed, pins, byHand],
  );
  // Le calcul suit la main d'un temps : la case touchée s'allume tout de suite, la liste bouge juste après.
  const have = useDeferredValue(hand.have);
  const { data } = hand;
  const ranked = useMemo(() => {
    if (!data || !countAll(have)) return null;
    const byId = new Map(list.map((row) => [row.id, row]));
    const { order, uses, rest } = rankWith(have, data, [...byId.keys()]);
    return { sorted: order.map((id) => byId.get(id)!), uses, rest, data };
  }, [data, have, list]);
  const shown = ranked && byHand ? ranked.sorted : list;

  const search = () => {
    // Le champ doit être à l'écran avant de recevoir le focus, dans le même appui : sinon l'iPhone n'ouvre pas le clavier.
    flushSync(() => setSearching(true));
    window.scrollTo({ top: 0 });
    input.current?.focus({ preventScroll: true });
  };
  useKeys((event) => {
    if (event.key !== '/' || !isFree(event)) return;
    event.preventDefault();
    search();
  });
  const onSearch = useEffectEvent(search);
  useLayoutEffect(() => {
    // La loupe de l'en-tête : au téléphone, elle cherche ici. Sur ordinateur, le champ est déjà là, elle ouvre la palette.
    const listen = (event: Event) => {
      if (isWide()) return;
      event.preventDefault();
      onSearch();
    };
    window.addEventListener(PAGE_SEARCH_EVENT, listen);
    return () => window.removeEventListener(PAGE_SEARCH_EVENT, listen);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), DONE);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async (row: CompRowView) => {
    if (row.code && (await copyCode(row.code))) setCopied(row.id);
  };
  const sortBy = (key: Sort | 'hand') => {
    setByFigure(key !== 'hand');
    setFlip(key === sort && !byHand ? !flip : false);
    if (key !== 'hand') setSort(key);
  };
  const setHand = (next: Have) => {
    // La main repart de zéro : le prochain objet reclassera de nouveau la liste.
    if (!countAll(next)) setByFigure(false);
    hand.change(next);
    hand.settle('tap');
  };
  const showHand = (open: boolean) => {
    flushSync(() => {
      if (open) setView('table');
      hand.toggle(open);
    });
    if (!open) return opener.current?.focus({ preventScroll: true });
    const panel = document.getElementById(HAND_PANEL);
    (isWide() ? panel?.querySelector('input') : panel)?.focus({ preventScroll: true });
    hand.settle('open');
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
    if (event.key === 'Escape') {
      if (!field && !hand.open) return;
      event.preventDefault();
      if (!field) showHand(false);
      else if (query || searching) endSearch();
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

  /** La fiche qu'on ouvre garde cette liste : sa précédente et sa suivante sont celles qu'on voit ici. */
  const leave = (event: React.MouseEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest('a[data-comp]')) return;
    leaveList();
    leaveTrail(
      (graph ? list : shown).map((row) => row.id),
      t('trail', { filter: typed ? 'search' : filter, sort: byHand ? 'hand' : sort }),
    );
  };

  const graph = view === 'graph';
  const everything = filter === 'all' && !typed;
  return (
    <section aria-label={t('listLabel')} onKeyDown={onKeyDown} onClickCapture={leave} data-searching={searching || undefined} data-hand={(hand.open && !graph) || undefined} className={styles.tool}>
      <Arrival />
      <Suspense fallback={null}>
        <HandAddress data={hand.data} onRead={hand.read} />
      </Suspense>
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
        <HandButton ref={opener} count={held} open={hand.open && !graph} className={styles.hand} onClick={() => showHand(!hand.open || graph)} />
        <div role="group" aria-label={t('view')} className={`${controls.segments} ${styles.views}`}>
          {VIEWS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={view === key} onClick={() => setView(key)}>
              <Icon name={key === 'table' ? 'list' : 'map'} small />
              {t(key === 'table' ? 'viewTable' : 'viewGraph')}
            </button>
          ))}
        </div>
      </div>

      {hand.open && !graph ? <HandPanel hand={hand} parts={parts} onChange={setHand} /> : null}

      <div className={styles.line}>
        <p className={styles.found} role="status">
          {!everything ? (
            t('some', { count: list.length, total: rows.length })
          ) : graph ? (
            t('mapTap')
          ) : held ? (
            t('hand.some', { count: held })
          ) : (
            <>
              <span>{t('scopeGames', { games: n.count(games) })}</span>
              <span>{t('scopeRank')}</span>
            </>
          )}
        </p>
        {graph ? null : (
          <span className={styles.sort}>
            <span aria-hidden="true">{t(`sortNames.${byHand ? 'hand' : sort}`)}</span>
            <Icon name="down" small />
            <select
              aria-label={t('sortBy')}
              value={byHand ? 'hand' : sort}
              onChange={(event) => {
                const key = event.target.value as Sort | 'hand';
                setByFigure(key !== 'hand');
                setFlip(false);
                if (key !== 'hand') setSort(key);
              }}
            >
              {(held ? (['hand', ...SORTS] as const) : SORTS).map((key) => (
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

      <div ref={start} className={styles.start}>
        {beyond ? <Beyond /> : null}
        {ranked && !graph && list.length && ranked.rest === list.length ? <p className={styles.nobody}>{t('hand.nobody')}</p> : null}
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
            rows={shown}
            units={units}
            items={items}
            sort={byHand ? 'hand' : sort}
            flip={flip}
            hand={ranked ?? undefined}
            onSort={sortBy}
            previous={previous}
            label={t('listLabel')}
            actionsOf={(row) => ({
              pinned: pins.includes(row.id),
              onPin: () => togglePin(row.id),
              copied: copied === row.id,
              onCopy: () => void copy(row),
            })}
          />
        )}
      </div>
    </section>
  );
}
