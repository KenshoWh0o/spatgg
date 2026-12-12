import { gradeTone, tierTone, type Grade, type Tier } from '@/lib/perf';
import type { TileSize } from './PlacementTile';
import perf from './perf.module.css';
import tile from './Tile.module.css';
import styles from './GradeBadge.module.css';

type Props =
  | { kind: 'grade'; value: Grade; category?: string; size?: TileSize }
  | { kind: 'tier'; value: Tier; category?: string; size?: TileSize };

/**
 * Pastille de note du profil (F à S++) ou de tier de compo (charte : GradeBadge).
 * Même forme et même échelle que la tuile de placement. Accompagnée du nom de la catégorie notée.
 */
export function GradeBadge(props: Props) {
  const tone = props.kind === 'grade' ? gradeTone(props.value) : tierTone(props.value);
  const badge = (
    <span className={`${tile.tile} ${tile[props.size ?? 'md']} ${perf[tone]}`}>{props.value}</span>
  );
  if (!props.category) return badge;
  return (
    <span className={styles.withLabel}>
      {badge}
      <span className={styles.category}>{props.category}</span>
    </span>
  );
}
