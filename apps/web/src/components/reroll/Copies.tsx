'use client';

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Stars } from '@/components/stage/Stars';
import { copiesOf, type Goal, type RollUnit } from '@/lib/reroll-tool';
import styles from './Copies.module.css';

/**
 * Les exemplaires de l'objectif, trois par étoile. Ceux qu'on a sont allumés : on en touche un pour dire « j'en ai
 * jusque-là ». Ceux qui manquent s'éclairent selon la chance de les trouver avec l'or choisi, écrite dessous.
 */
export function Copies({ unit, goal, owned, chances, onOwned }: { unit: RollUnit; goal: Goal; owned: number; chances: number[]; onOwned: (owned: number) => void }) {
  const t = useTranslations('reroll');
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
              const chance = chances[k - owned - 1] ?? 0;
              // Arrondi vers le bas : « 99 % » n'est jamais « à coup sûr ».
              const said = k > owned ? <b>{chance > 0 && chance < 0.01 ? t('rare') : t('share', { share: Math.floor(Math.min(chance, 0.99) * 100) })}</b> : null;
              const slot = { className: styles.slot, 'data-copy': k, style: { '--chance': chance } as CSSProperties };
              // Le dernier exemplaire, c'est l'objectif : l'avoir, ce serait avoir fini.
              if (k === all)
                return (
                  <span key={k} {...slot}>
                    {face}
                    {said}
                  </span>
                );
              return (
                <label key={k} {...slot} data-on={k <= owned || undefined}>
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
                  {said}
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
