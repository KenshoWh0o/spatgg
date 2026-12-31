'use client';

import { Suspense, useDeferredValue, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { openPalette } from '@/components/search/SearchButton';
import { SearchHead } from '@/components/search/SearchHead';
import { usePageSearch } from '@/components/search/use-page-search';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { Menu } from '@/components/ui/Menu';
import { FILTERS, listComps, SORTS, type Sort } from '@/lib/comp-list';
import type { CompRows } from '@/lib/comp-rows';
import { numbers } from '@/lib/format';
import { countAll, rankWith, type Have } from '@/lib/have';
import type { MapLayout } from '@/lib/meta-map';
import { useRemembered } from '@/lib/remember';
import { isWide } from '@/lib/screen';
import { Arrival } from './Arrival';
import { CompTable } from './CompTable';
import { HAND_PANEL, HandAddress, HandButton } from './Hand';
import { HandPanel } from './HandPanel';
import { MetaMap } from './MetaMap';
import styles from './MetaTool.module.css';
import { useHand, type Parts } from './use-hand';
import { useRows } from './use-rows';

const VIEWS = ['table', 'graph'] as const;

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
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const { pins, actionsOf, onRowKey, leave } = useRows(rows);
  const [filter, setFilter] = useRemembered('meta-style', FILTERS, 'all');
  const [sort, setSort] = useRemembered('meta-tri', SORTS, 'avg');
  const [flip, setFlip] = useState(false);
  const [view, setView] = useRemembered('meta-vue', VIEWS, 'table');
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const start = useRef<HTMLDivElement>(null);
  const hand = useHand(parts, start);
  const opener = useRef<HTMLButtonElement>(null);
  /** Vrai quand on a choisi de trier par un chiffre, des objets en main. */
  const [byFigure, setByFigure] = useState(false);

  const typed = useDeferredValue(search.query);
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
  const seeAll = () => {
    search.clear();
    setFilter('all');
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape') return onRowKey(event, input.current);
    // Échap dans le champ : il s'en occupe (SearchHead).
    if (event.defaultPrevented || !hand.open) return;
    event.preventDefault();
    showHand(false);
  };

  const graph = view === 'graph';
  const everything = filter === 'all' && !typed;
  const trail = t('trail', { filter: typed ? 'search' : filter, sort: byHand ? 'hand' : sort });
  return (
    <section aria-label={t('listLabel')} onKeyDown={onKeyDown} onClickCapture={(event) => leave(event, (graph ? list : shown).map((row) => row.id), trail)} data-searching={search.open || undefined} data-hand={(hand.open && !graph) || undefined} className={styles.tool}>
      <Arrival />
      <Suspense fallback={null}>
        <HandAddress data={hand.data} onRead={hand.read} />
      </Suspense>
      <SearchHead
        title={t('title')}
        note={t('note', { patch, games: n.count(games) })}
        short={t('patch', { patch })}
        search={search}
        input={input}
        label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
      />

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
          <Menu
            label={tu('sortBy')}
            value={byHand ? 'hand' : sort}
            options={(held ? (['hand', ...SORTS] as const) : SORTS).map((key) => ({ value: key, label: t(`sortNames.${key}`) }))}
            onPick={(key) => {
              setByFigure(key !== 'hand');
              setFlip(false);
              if (key !== 'hand') setSort(key);
            }}
            className={styles.sort}
          />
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
              <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={() => openPalette(search.query)}>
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
            actionsOf={actionsOf}
          />
        )}
      </div>
    </section>
  );
}
