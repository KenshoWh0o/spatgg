import type { CSSProperties } from 'react';
import styles from './Stars.module.css';

/** Étoiles d'une unité : une forme par étoile, dans l'or du jeu. Le nombre est toujours dit ailleurs en toutes lettres. */
export const Stars = ({ count, className }: { count: number; className?: string }) => (
  <span className={className ? `${styles.stars} ${className}` : styles.stars} style={{ '--n': count } as CSSProperties}>
    <i />
  </span>
);
