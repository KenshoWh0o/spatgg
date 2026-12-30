import { placeTone } from '@/lib/perf';
import styles from './PlaceTile.module.css';

/** Tuile d'une place : 1 porte le prisme, 2 à 4 restent vives, 5 à 8 s'effacent. */
export function PlaceTile({ place, size = 'md', label }: { place: number; size?: 'sm' | 'md' | 'lg'; label?: string }) {
  return (
    <span className={`${styles.tile} ${styles[size]}`} data-tone={placeTone(place)}>
      {label ? <span className="sr-only">{label}</span> : null}
      <span aria-hidden={label ? true : undefined}>{place}</span>
    </span>
  );
}
