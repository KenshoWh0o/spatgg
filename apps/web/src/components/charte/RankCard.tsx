import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import styles from './RankCard.module.css';

type Props = {
  /** Seul le rang Émeraude a ses couleurs dans la charte pour l'instant. */
  rank: 'emerald';
  /** Emblème officiel du rang (CommunityDragon). */
  emblemSrc: string;
  tierLabel: string;
  lp: number;
  /** Progression dans la division, entre 0 et 1. */
  progress: number;
  /** Ligne secondaire : pic de la saison et variation récente. */
  details?: ReactNode;
};

/** Carte du rang classé : emblème, palier, LP et jauge (charte : RankCard). */
export function RankCard({ rank, emblemSrc, tierLabel, lp, progress, details }: Props) {
  const t = useTranslations('ui');
  return (
    <div className={`${styles.card} ${styles[rank]}`}>
      <img src={emblemSrc} alt={tierLabel} className={styles.emblem} />
      <div className={styles.body}>
        <div className={styles.top}>
          <span className={styles.tier}>{tierLabel}</span>
          <span className={styles.lp}>{t('lp', { lp })}</span>
        </div>
        <div
          className={styles.gauge}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-label={tierLabel}
        >
          <span className={styles.fill} style={{ inlineSize: `${Math.round(progress * 100)}%` }} />
        </div>
        {details ? <div className={styles.details}>{details}</div> : null}
      </div>
    </div>
  );
}
