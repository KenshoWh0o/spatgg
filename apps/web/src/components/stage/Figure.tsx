import type { ReactNode } from 'react';
import styles from './Figure.module.css';

/** Une rangée de chiffres. Téléphone : un panneau de cases égales ; ordinateur : posés sur la ligne. */
export function Figures({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={className ? `${styles.figures} ${className}` : styles.figures}>{children}</dl>;
}

/** Un chiffre et ce qu'il mesure, dans une rangée `Figures`. */
export const Figure = ({ value, label, note }: { value: ReactNode; label: ReactNode; note?: ReactNode }) => (
  <div className={styles.figure}>
    <dt className={styles.label}>
      {label}
      {note ? <span className={styles.note}> {note}</span> : null}
    </dt>
    <dd className={styles.value}>{value}</dd>
  </div>
);
