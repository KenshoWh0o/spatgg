import type { ReactNode } from 'react';
import styles from './PageHead.module.css';

/** L'en-tête d'une page, sur une ligne : son nom, une précision, et les commandes de la page à droite. */
export function PageHead({ title, note, children, className }: { title: ReactNode; note?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <header className={className ? `${styles.head} ${className}` : styles.head}>
      <h1>{title}</h1>
      {note ? <p className={styles.note}>{note}</p> : null}
      {children ? <div className={styles.do}>{children}</div> : null}
    </header>
  );
}
