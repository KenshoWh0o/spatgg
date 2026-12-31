import { placeTone } from '@/lib/perf';
import styles from './PlaceTile.module.css';

/** Tuile d'une place : or pour une victoire, clair pour un top 4, foncé pour une défaite. Le chiffre est toujours écrit. */
export function PlaceTile({ place, size = 'md', label }: { place: number; size?: 'sm' | 'md' | 'lg'; label?: string }) {
  return (
    <span className={`${styles.tile} ${styles[size]}`} data-tone={placeTone(place)}>
      {label ? <span className="sr-only">{label}</span> : null}
      <span aria-hidden={label ? true : undefined}>{place}</span>
    </span>
  );
}
