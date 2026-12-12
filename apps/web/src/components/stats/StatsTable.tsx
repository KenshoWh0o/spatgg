'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import chip from '@/components/charte/Chip.module.css';
import perf from '@/components/charte/perf.module.css';
import { averageTone } from '@/lib/perf';
import styles from './StatsTable.module.css';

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
  n: number;
  avg: number;
  top4: number;
  win: number;
  pick: number;
};

type SortKey = 'avg' | 'top4' | 'win' | 'pick';
const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

/**
 * Classement triable (place, top 4, victoire, jouée), filtrable et cherchable, sur fond plein.
 * Les lignes sous le seuil de fiabilité restent visibles mais grisées.
 */
export function StatsTable({
  rows,
  filters,
  reliable,
}: {
  rows: StatsRow[];
  filters: { id: string; label: string }[];
  reliable: number;
}) {
  const t = useTranslations('statsPage');
  const format = useFormatter();
  const [sort, setSort] = useState<SortKey>('avg');
  const [filter, setFilter] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const list = rows.filter(
      (r) => (filter == null || r.group === filter) && (!q || r.name.toLocaleLowerCase().includes(q)),
    );
    // Lignes fiables d'abord, puis tri ; la place se trie du meilleur (plus petit) au moins bon.
    return list.sort(
      (a, b) =>
        Number(b.n >= reliable) - Number(a.n >= reliable) ||
        (sort === 'avg' ? a.avg - b.avg : b[sort] - a[sort]) ||
        b.n - a.n,
    );
  }, [rows, filter, query, sort, reliable]);

  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number, digits = 0) => format.number(x, { style: 'percent', maximumFractionDigits: digits });
  const columns: { key: SortKey; wide?: boolean }[] = [
    { key: 'avg' },
    { key: 'top4' },
    { key: 'win', wide: true },
    { key: 'pick', wide: true },
  ];

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <label className={styles.search}>
          <span className="sr-only">{t('searchLabel')}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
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
      </div>
      <p className={styles.meta} aria-live="polite">
        {t('count', { count: shown.length })} · {t('threshold', { count: reliable })}
      </p>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.rankHead}>
              <span className="sr-only">#</span>
            </th>
            <th scope="col" className={styles.nameHead}>
              <span className="sr-only">{t('searchPlaceholder')}</span>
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
          </tr>
        </thead>
        <tbody>
          {shown.map((r, index) => {
            const low = r.n < reliable;
            return (
              <tr key={r.id} className={low ? styles.low : undefined}>
                <td className={styles.rank}>{index + 1}</td>
                <th scope="row" className={styles.name}>
                  <span className={styles.nameInner}>
                    <img src={r.icon} alt="" className={styles.icon} data-cost={r.cost} loading="lazy" decoding="async" />
                    <span className={styles.nameText}>
                      <span className={styles.nameMain}>{r.name}</span>
                      <span className={styles.sub}>
                        {r.sub ? `${r.sub} · ` : ''}
                        {t('games', { count: format.number(r.n) })}
                        {low ? ` · ${t('lowSample')}` : ''}
                      </span>
                    </span>
                  </span>
                </th>
                <td className={`${styles.num} ${styles.avg} ${low ? '' : TEXT[averageTone(r.avg)]}`}>
                  {format.number(r.avg, two)}
                </td>
                <td className={styles.num}>{pct(r.top4)}</td>
                <td className={`${styles.num} ${styles.wide}`}>{pct(r.win)}</td>
                <td className={`${styles.num} ${styles.wide}`}>{pct(r.pick, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {shown.length === 0 ? <p className={styles.meta}>{t('noResult')}</p> : null}
    </div>
  );
}
