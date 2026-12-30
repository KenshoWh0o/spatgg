'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Stars } from '@/components/stage/Stars';
import { numbers } from '@/lib/format';
import { copiesOf, type Goal, type RollUnit } from '@/lib/reroll-tool';
import styles from './Copies.module.css';

/**
 * Les exemplaires de l'objectif, trois par étoile. Ceux qu'on a sont allumés : on en touche un pour dire « j'en ai
 * jusque-là ». Ceux qui manquent portent la chance de les trouver avec l'or choisi.
 */
export function Copies({ unit, goal, owned, chances, onOwned }: { unit: RollUnit; goal: Goal; owned: number; chances: number[]; onOwned: (owned: number) => void }) {
  const t = useTranslations('reroll');
  const n = numbers(useLocale());
  const all = copiesOf(goal);
  if (all === 1) return null;
  const groups = Array.from({ length: all / 3 }, (_, g) => [1, 2, 3].map((i) => g * 3 + i));
  return (
    <div role="radiogroup" aria-labelledby="exemplaires" className={styles.copies}>
      <div className={styles.top}>
        <span id="exemplaires">{t('owned')}</span>
        <label className={styles.nothing}>
          <input type="radio" name="exemplaires" checked={owned === 0} onChange={() => onOwned(0)} />
          <span>{t('ownedNone')}</span>
        </label>
      </div>
      <div className={styles.slots}>
        {groups.map((group) => (
          <span key={group[0]} className={styles.group} data-full={owned >= group[2] || undefined}>
            {group.map((k) => {
              const face = <img src={unit.icon} alt="" width={64} height={64} decoding="async" draggable={false} />;
              const chance = k > owned ? <b>{n.percent(chances[k - owned - 1] ?? 0)}</b> : null;
              // Le dernier exemplaire, c'est l'objectif : l'avoir, ce serait avoir fini.
              if (k === all)
                return (
                  <span key={k} className={styles.slot} data-goal="">
                    {face}
                    {chance}
                  </span>
                );
              return (
                <label key={k} className={styles.slot} data-on={k <= owned || undefined}>
                  <input
                    type="radio"
                    name="exemplaires"
                    checked={owned === k}
                    onChange={() => onOwned(k)}
                    // Retoucher le dernier qu'on a : on ne l'a plus.
                    onClick={() => owned === k && onOwned(k - 1)}
                    aria-label={t('copies', { count: k })}
                  />
                  {face}
                  {chance}
                </label>
              );
            })}
            {owned >= group[2] ? <Stars count={2} className={styles.star} /> : null}
          </span>
        ))}
      </div>
      <p className={styles.hint}>{t('ownedHint')}</p>
    </div>
  );
}
