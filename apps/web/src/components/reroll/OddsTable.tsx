'use client';

import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import { LEVELS, type RollData } from '@/lib/reroll-tool';
import styles from './OddsTable.module.css';

const COSTS = [1, 2, 3, 4, 5] as const;

/**
 * La référence : toutes les chances en boutique, l'XP de chaque niveau et la réserve. La ligne du niveau choisi et la
 * colonne du coût choisi s'éclairent, comme dans la table des recettes.
 */
export function OddsTable({ data, stock, cost, level, onLevel }: { data: RollData; stock: { copies: number[]; champions: number[] }; cost: number; level: number; onLevel: (level: number) => void }) {
  const t = useTranslations('reroll');
  const n = numbers(useLocale());
  const column = Math.min(cost, 5);
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <caption className="sr-only">{t('oddsCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('levelColumn')}</th>
            {COSTS.map((c) => (
              <th key={c} scope="col" data-cost={c} data-on={c === column || undefined}>
                {t('goldValue', { gold: c })}
              </th>
            ))}
            <th scope="col">{t('xpColumn')}</th>
          </tr>
        </thead>
        <tbody>
          {LEVELS.map((l) => (
            <tr key={l} data-on={l === level || undefined}>
              <th scope="row">
                <button type="button" aria-pressed={l === level} aria-label={t('levelPick', { level: l })} onClick={() => onLevel(l)}>
                  {l}
                </button>
              </th>
              {data.odds[l - 1].map((share, i) => (
                <td key={i} data-cost={i + 1} data-on={i + 1 === column || undefined} data-none={share === 0 || undefined} style={{ '--h': share } as CSSProperties}>
                  {share ? n.percent(share) : '0'}
                </td>
              ))}
              <td>{data.xp[l] ?? t('xpNone')}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t('copiesRow')}</th>
            {stock.copies.map((count, i) => (
              <td key={i}>{count}</td>
            ))}
            <td />
          </tr>
          <tr>
            <th scope="row">{t('championsRow')}</th>
            {stock.champions.map((count, i) => (
              <td key={i}>{count}</td>
            ))}
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
