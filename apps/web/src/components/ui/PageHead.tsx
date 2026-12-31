import type { ReactNode } from 'react';
import styles from './PageHead.module.css';

/** L'en-tête d'une page, sur une ligne : son nom, ce qui le complète (`beside`), une précision, et ses commandes à droite. */
export function PageHead({
  title,
  beside,
  note,
  children,
  className,
}: {
  title: ReactNode;
  beside?: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={className ? `${styles.head} ${className}` : styles.head}>
      <h1>{title}</h1>
      {beside}
      {note ? <p className={styles.note}>{note}</p> : null}
      {children ? <div className={styles.do}>{children}</div> : null}
    </header>
  );
}
