import type { ReactNode } from 'react';
import styles from './Lines.module.css';

/** Des lignes séparées d'un filet, jamais des cartes : voir Line. */
export const Lines = ({ label, className, children }: { label?: string; className?: string; children: ReactNode }) => (
  <ul aria-label={label} className={className ? `${styles.lines} ${className}` : styles.lines}>
    {children}
  </ul>
);

/** Une image, un nom et sa précision, un chiffre à droite. Quand le nom est un lien, toute la ligne se touche. */
export const Line = ({
  icon,
  name,
  detail,
  mark,
  value,
  margin,
}: {
  icon: ReactNode;
  name: ReactNode;
  detail?: ReactNode;
  mark?: ReactNode;
  value?: ReactNode;
  margin?: string;
}) => (
  <li>
    {icon}
    <span className={styles.about}>
      {name}
      {detail ? <small>{detail}</small> : null}
    </span>
    {mark}
    {value === undefined ? null : (
      <span className={styles.value}>
        <strong>{value}</strong>
        {margin ? <small>{margin}</small> : null}
      </span>
    )}
  </li>
);
