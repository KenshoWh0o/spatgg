'use client';

import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import { LEVELS } from '@/lib/reroll-tool';
import styles from './Levels.module.css';

/** Le niveau, choisi sur ce qu'il donne : une colonne par niveau, haute comme la chance d'y voir ce coût. */
export function Levels({ cost, odds, level, onLevel }: { cost: number; odds: number[][]; level: number; onLevel: (level: number) => void }) {
  const t = useTranslations('reroll');
  const n = numbers(useLocale());
  const column = Math.min(cost, 5) - 1;
  const best = Math.max(...LEVELS.map((l) => odds[l - 1][column]));
  return (
    <fieldset className={styles.levels} data-cost={Math.min(cost, 5)}>
      <legend>{t('level')}</legend>
      <p className={styles.hint}>{t('levelHint', { cost })}</p>
      <div className={styles.bank}>
        {LEVELS.map((l) => {
          const share = odds[l - 1][column];
          return (
            <label key={l} className={styles.strip} data-none={share === 0 || undefined}>
              <input
                type="radio"
                name="niveau"
                checked={level === l}
                onChange={() => onLevel(l)}
                aria-label={t('levelSaid', { level: l, share: n.percent(share), cost })}
              />
              <span className={styles.share}>{n.percent(share)}</span>
              <i style={{ '--h': share / best } as CSSProperties} />
              <b>{l}</b>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
