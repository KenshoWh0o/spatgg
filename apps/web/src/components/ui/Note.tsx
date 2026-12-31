import type { ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import styles from './Note.module.css';

/** Les explications d'une page, repliées en bas : comment lire les chiffres, d'où ils viennent, leurs limites. */
export const Note = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className={styles.note}>
    <summary>
      <h2>{title}</h2>
      <Icon name="down" small className={styles.arrow} />
    </summary>
    <div className={styles.body}>{children}</div>
  </details>
);
