import type { Tier } from '@spatgg/stats';
import styles from './TierMark.module.css';

/** Lettre de tier. S est la seule à porter le prisme. */
export function TierMark({ tier, size = 'md' }: { tier: Tier; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`${styles.mark} ${styles[size]}`} data-tier={tier}>
      {tier}
    </span>
  );
}
