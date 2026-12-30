import { useTranslations } from 'next-intl';
import type { AugmentTier } from '@/lib/openings';
import styles from './RankMark.module.css';

/** Le rang d'un augment : un hexagone dans son métal, avec son initiale. Sans rang : libre. */
export function RankMark({ rank }: { rank: AugmentTier | null }) {
  const t = useTranslations('openings');
  return (
    <span className={styles.mark} data-rank={rank ?? undefined}>
      <span aria-hidden="true">{rank ? t(`letters.${rank}`) : '?'}</span>
      <span className="sr-only">{rank ? t(`ranks.${rank}`) : t('free')} </span>
    </span>
  );
}
