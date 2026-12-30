import type { ReactNode } from 'react';
import type { Tier } from '@spatgg/stats';
import styles from './Figure.module.css';

/** Une rangée de chiffres : les valeurs partagent leur ligne de base, les libellés commencent à la même hauteur. */
export function Figures({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={className ? `${styles.figures} ${className}` : styles.figures}>{children}</dl>;
}

/** Un chiffre et ce qu'il mesure, dans une rangée `Figures`. `tier` teinte une place moyenne selon l'échelle du site. */
export function Figure({
  value,
  label,
  size = 'md',
  tier,
  note,
}: {
  value: ReactNode;
  label: ReactNode;
  size?: 'md' | 'lg' | 'xl';
  tier?: Tier;
  note?: ReactNode;
}) {
  return (
    <div className={`${styles.figure} ${styles[size]}`}>
      <dt className={styles.label}>
        {label}
        {note ? <span className={styles.note}> {note}</span> : null}
      </dt>
      <dd className={styles.value} data-tier={tier}>
        {value}
      </dd>
    </div>
  );
}
