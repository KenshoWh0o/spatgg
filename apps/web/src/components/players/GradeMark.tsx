import { gradeTone } from '@/lib/perf';
import type { AxisView } from '@/lib/players/profile';
import styles from './GradeMark.module.css';

/** Une note du style de jeu, de F à S++. Seuls les S sont en or. `tip` : ce qu'elle veut dire. */
export const GradeMark = ({ grade, tip }: { grade: NonNullable<AxisView['grade']>; tip?: string }) => (
  <span className={styles.grade} data-tone={gradeTone(grade)} data-tip={tip ? `text:${tip}` : undefined}>
    {grade}
  </span>
);
