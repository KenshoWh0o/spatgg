'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import chip from '@/components/charte/Chip.module.css';
import perf from '@/components/charte/perf.module.css';
import { Icon } from '@/components/icons/Icon';
import { averageTone } from '@/lib/perf';
import styles from './StatsTable.module.css';
import { matchesSearch } from '@/lib/search';

export type StatsRow = {
  id: string;
  name: string;
  icon: string;
  /** Précision sous le nom (coût, palier, porteur, condition de déblocage…). */
  sub?: string;
  /** Clé du filtre auquel la ligne appartient. */
  group?: string;
  /** Coût du champion, pour la bordure de l'icône. */
  cost?: number;
  /** Clé du podium : deux lignes de même clé n'y figurent pas ensemble (un palier par trait). */
  podiumKey?: string;
  /** Faux : la ligne n'entre pas au podium (trait unique, qui reprend les chiffres de son champion). */
  podium?: boolean;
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

/**
 * Classement d'une catégorie (maquette stats) : recherche, filtres, podium des 3 meilleures places moyennes
 * parmi les lignes affichées, puis la liste triable (place, top 4, victoire, jouée) avec une barre de
 * performance sous chaque nom. Les lignes sous le seuil de fiabilité restent visibles mais grisées.
 */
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

export function StatsTable({
  category,
  rows,
  filters,
  defaultFilter = null,
  reliable,
}: {
  category: Category;
  rows: StatsRow[];
  filters: { id: string; label: string }[];
  defaultFilter?: string | null;
  reliable: number;
}) {
  const t = useTranslations('statsPage');
  const format = useFormatter();
  const [sort, setSort] = useState<SortKey>('avg');
  const [filter, setFilter] = useState<string | null>(defaultFilter);
  const [query, setQuery] = useState('');
  // Une recherche venue de la palette vise une ligne précise : aucun filtre ne doit la cacher.
  const applyUrlQuery = useCallback((q: string) => {
    setQuery(q);
    setFilter(null);
  }, []);

  const shown = useMemo(() => {
    const list = rows.filter(
      (r) => (filter == null || r.group === filter) && matchesSearch(r.name, query),
    );
    // Lignes fiables d'abord, puis tri ; la place se trie du meilleur (plus petit) au moins bon.
    return list.sort(
      (a, b) =>
        Number(b.n >= reliable) - Number(a.n >= reliable) ||
        (sort === 'avg' ? a.avg - b.avg : b[sort] - a[sort]) ||
        b.n - a.n,
    );
  }, [rows, filter, query, sort, reliable]);

  const podium = useMemo(() => {
    const seen = new Set<string>();
    return shown
      .filter((r) => r.n >= reliable && r.podium !== false)
      .sort((a, b) => a.avg - b.avg)
      .filter((r) => {
        const key = r.podiumKey ?? r.id;
        return seen.has(key) ? false : (seen.add(key), true);
      })
      .slice(0, 3);
  }, [shown, reliable]);

  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number, digits = 0) => format.number(x, { style: 'percent', maximumFractionDigits: digits });
  const impact = (avg: number) => format.number(avg - BASELINE, { ...two, signDisplay: 'exceptZero' });
  const bar = (avg: number) => Math.min(1, Math.max(0.04, (BAR_WORST - avg) / (BAR_WORST - BAR_BEST)));
  const columns: { key: SortKey; wide?: boolean }[] = [{ key: 'avg' }, { key: 'top4' }, { key: 'win', wide: true }, { key: 'pick' }];

  return (
    <div className={styles.wrap}>
      <Suspense fallback={null}>
        <UrlQuery onQuery={applyUrlQuery} />
      </Suspense>
      <label className={styles.search}>
        <span className="sr-only">{t('searchLabel')}</span>
        <span className={styles.searchIcon} aria-hidden="true">
          <Icon name="search" />
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(`searchPlaceholder.${category}`)}
          className={styles.input}
        />
      </label>

      {filters.length ? (
        <div className={styles.filters} role="group" aria-label={t('filterLabel')}>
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
      ) : null}

      {podium.length === 3 ? (
        <ol className={styles.podium} aria-label={t('podiumLabel', { count: reliable })}>
          {podium.map((r, index) => (
            <li key={r.id} className={styles.step} data-place={index + 1}>
              <span className={styles.place} aria-label={t('place', { place: index + 1 })}>
                {index + 1}
              </span>
              <img src={r.icon} alt="" className={styles.stepIcon} data-cost={r.cost} loading="lazy" decoding="async" />
              <h3 className={styles.stepName}>{r.name}</h3>
              <span className={`${styles.stepValue} ${TEXT[averageTone(r.avg)]}`}>{format.number(r.avg, two)}</span>
            </li>
          ))}
        </ol>
      ) : null}

      <p className={styles.meta} aria-live="polite">
        {t(`shown.${category}`, { count: shown.length })}
      </p>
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
        <tbody>
          {shown.map((r) => {
            const low = r.n < reliable;
            const tone = low ? 'faint' : averageTone(r.avg);
            return (
              <tr key={r.id} className={low ? styles.low : undefined}>
                <th scope="row" className={styles.name}>
                  <span className={styles.nameInner}>
                    <img src={r.icon} alt="" className={styles.icon} data-cost={r.cost} loading="lazy" decoding="async" />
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
          })}
        </tbody>
      </table>
      {shown.length === 0 ? <p className={styles.meta}>{t('noResult')}</p> : null}
      <p className={styles.foot}>{t('greyNote', { count: reliable })}</p>
    </div>
  );
}
