import { useLocale } from 'next-intl';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import styles from './Avg.module.css';

/** Une place moyenne, teintée selon l'échelle du site. `thin` : trop peu de plateaux pour la teinter. */
export function Avg({ value, thin = false }: { value: number; thin?: boolean }) {
  const n = numbers(useLocale());
  return (
    <span className={styles.avg} data-tier={thin ? undefined : averageTier(value)}>
      {n.place(value)}
    </span>
  );
}

/** Un écart de place : moins, c'est mieux. Il ne prend une couleur que s'il dépasse la marge d'erreur. */
export function Delta({ value, sure = true }: { value: number; sure?: boolean }) {
  const n = numbers(useLocale());
  return (
    <span className={styles.delta} data-way={sure && value !== 0 ? (value < 0 ? 'up' : 'down') : undefined}>
      {n.signed(value)}
    </span>
  );
}
