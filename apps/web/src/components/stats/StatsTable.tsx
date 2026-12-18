'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import chip from '@/components/charte/Chip.module.css';
import perf from '@/components/charte/perf.module.css';
import { Icon } from '@/components/icons/Icon';
import { averageTone } from '@/lib/perf';
import styles from './StatsTable.module.css';
import { useEarlyInput } from '@/lib/early-input';
import { matchesSearch } from '@/lib/search';

export type StatsRow = {
  id: string;
  name: string;
  icon: string;
  /** Infobulle de l'icône (« unit:<id> », « item:<id> », « trait:<id> ») : l'élément du jeu, pas la ligne. */
  tip: string;
  /** Précision sous le nom (coût, palier, porteur, condition de déblocage…). */
  sub?: string;
  /** Clé du filtre auquel la ligne appartient. */
  group?: string;
  /** Coût du champion, pour la bordure de l'icône. */
  cost?: number;
  n: number;
  avg: number;
  top4: number;
  win: number;
  pick: number;
};

type SortKey = 'avg' | 'top4' | 'win' | 'pick';
type Category = 'items' | 'champions' | 'traits' | 'emblems' | 'unlocks';
const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };
const BAR = { gold: styles.barGold, violet: styles.barViolet, blue: styles.barBlue, faint: styles.barFaint };

/** Place moyenne de référence : l'impact d'un élément est son écart à 4,5 (cahier des charges). */
const BASELINE = 4.5;
/** Barre de performance : vide à 5 de place moyenne, pleine à 3 (maquette stats). */
const BAR_WORST = 5;
const BAR_BEST = 3;
/** Colonnes de chiffres, intertitre des lignes peu fiables compris : nom + 4 triables + impact. */
const COLUMNS = 6;

/**
 * Applique au tableau la recherche portée par l'adresse (?q=…, posée par la palette de recherche), au
 * chargement comme après une navigation vers la même page. Isolé dans son Suspense : lire l'adresse ne
 * retire pas le tableau de la page prérendue.
 */
function UrlQuery({ onQuery }: { onQuery: (query: string) => void }) {
  const query = useSearchParams().get('q');
  useEffect(() => {
    if (query != null) onQuery(query);
  }, [query, onQuery]);
  return null;
}

/**
 * Classement d'une catégorie : catégories et filtres (colonne collante à gauche sur ordinateur), recherche,
 * puis la liste triable (place, top 4, victoire, jouée, impact) sous un en-tête collé sous celui du site,
 * avec une barre de performance sous chaque nom et l'infobulle de l'élément sur son icône. Les lignes sous le
 * seuil de fiabilité restent visibles, grisées, regroupées en fin de liste sous un intertitre qui les explique.
 */
export function StatsTable({
  category,
  rows,
  filters,
  defaultFilter = null,
  reliable,
  nav,
  children,
}: {
  category: Category;
  rows: StatsRow[];
  filters: { id: string; label: string }[];
  defaultFilter?: string | null;
  reliable: number;
  /** Navigation entre catégories, en tête de la colonne de gauche. */
  nav: ReactNode;
  /** Sous le tableau (notes sur les données). */
  children?: ReactNode;
}) {
  const t = useTranslations('statsPage');
  const format = useFormatter();
  const filterTitle = useId();
  const [sort, setSort] = useState<SortKey>('avg');
  const [filter, setFilter] = useState<string | null>(defaultFilter);
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  useEarlyInput(searchInput, query, setQuery);
  // Une recherche venue de la palette vise une ligne précise : aucun filtre ne doit la cacher.
  const applyUrlQuery = useCallback((q: string) => {
    setQuery(q);
    setFilter(null);
  }, []);

  const shown = useMemo(() => {
    const list = rows.filter(
      (r) => (filter == null || r.group === filter) && matchesSearch(r.name, query),
    );
    // La place se trie du meilleur (plus petit) au moins bon ; à égalité, la ligne la plus jouée d'abord.
    return list.sort((a, b) => (sort === 'avg' ? a.avg - b.avg : b[sort] - a[sort]) || b.n - a.n);
  }, [rows, filter, query, sort]);
  const solid = shown.filter((r) => r.n >= reliable);
  const shaky = shown.filter((r) => r.n < reliable);

  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number, digits = 0) => format.number(x, { style: 'percent', maximumFractionDigits: digits });
  const impact = (avg: number) => format.number(avg - BASELINE, { ...two, signDisplay: 'exceptZero' });
  const bar = (avg: number) => Math.min(1, Math.max(0.04, (BAR_WORST - avg) / (BAR_WORST - BAR_BEST)));
  const columns: { key: SortKey; wide?: boolean }[] = [{ key: 'avg' }, { key: 'top4' }, { key: 'win', wide: true }, { key: 'pick' }];

  const line = (r: StatsRow) => {
    const low = r.n < reliable;
    const tone = low ? 'faint' : averageTone(r.avg);
    return (
      <tr key={r.id} className={low ? styles.low : undefined}>
        <th scope="row" className={styles.name}>
          <span className={styles.nameInner}>
            <img
              src={r.icon}
              alt=""
              className={styles.icon}
              data-cost={r.cost}
              data-tip={r.tip}
              loading="lazy"
              decoding="async"
            />
            <span className={styles.nameText}>
              <span className={styles.nameMain}>{r.name}</span>
              <span className={styles.sub}>
                {r.sub ? `${r.sub}, ` : ''}
                {t('games', { count: r.n })}
              </span>
              <span className={styles.track} aria-hidden="true">
                <span className={`${styles.bar} ${BAR[tone]}`} style={{ inlineSize: `${Math.round(bar(r.avg) * 100)}%` }} />
              </span>
            </span>
          </span>
        </th>
        <td className={`${styles.num} ${styles.avg} ${TEXT[tone]}`}>{format.number(r.avg, two)}</td>
        <td className={styles.num}>{pct(r.top4)}</td>
        <td className={`${styles.num} ${styles.wide}`}>{pct(r.win)}</td>
        <td className={styles.num}>{pct(r.pick, 1)}</td>
        <td className={`${styles.num} ${styles.wide}`}>{impact(r.avg)}</td>
      </tr>
    );
  };

  return (
    <div className={styles.layout}>
      <Suspense fallback={null}>
        <UrlQuery onQuery={applyUrlQuery} />
      </Suspense>

      <div className={styles.side}>
        {nav}
        {filters.length ? (
          <div className={styles.filterBlock}>
            <p id={filterTitle} className={styles.filterTitle}>
              {t('filterTitle', { category })}
            </p>
            <div className={styles.filters} role="group" aria-labelledby={filterTitle}>
              <button type="button" className={chip.chip} aria-pressed={filter == null} onClick={() => setFilter(null)}>
                {t('all')}
              </button>
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={chip.chip}
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(filter === f.id ? null : f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.main}>
        <div className={styles.tools}>
          <label className={styles.search}>
            <span className="sr-only">{t('searchLabel')}</span>
            <span className={styles.searchIcon} aria-hidden="true">
              <Icon name="search" />
            </span>
            <input
              ref={searchInput}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(`searchPlaceholder.${category}`)}
              className={styles.input}
            />
          </label>
          <p className={styles.meta} aria-live="polite">
            {t(`shown.${category}`, { count: shown.length })}
          </p>
        </div>

        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.nameHead}>
                <span className="sr-only">{t('nameColumn')}</span>
              </th>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={`${styles.numHead} ${c.wide ? styles.wide : ''}`}
                  aria-sort={sort === c.key ? (c.key === 'avg' ? 'ascending' : 'descending') : undefined}
                >
                  <button type="button" className={styles.sort} aria-pressed={sort === c.key} onClick={() => setSort(c.key)}>
                    {t(`sort.${c.key}`)}
                  </button>
                </th>
              ))}
              <th scope="col" className={`${styles.numHead} ${styles.wide}`}>
                <span className={styles.plain}>{t('impact')}</span>
              </th>
            </tr>
          </thead>
          <tbody>{solid.map(line)}</tbody>
          {shaky.length ? (
            <tbody>
              <tr>
                <th scope="rowgroup" colSpan={COLUMNS} className={styles.divider}>
                  {t('lowTitle', { count: reliable })}
                </th>
              </tr>
              {shaky.map(line)}
            </tbody>
          ) : null}
        </table>
        {shown.length === 0 ? <p className={styles.empty}>{t('noResult')}</p> : null}
        <p className={styles.foot}>{t('impactNote')}</p>
        {children}
      </div>
    </div>
  );
}
