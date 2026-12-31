'use client';

import { useId, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import styles from './Fold.module.css';

/**
 * Un bloc de détail. Ordinateur : ouvert, son titre au-dessus. Téléphone : replié, avec sa réponse en une phrase ; un
 * appui montre le reste. Deux titres dans la page, un seul affiché : l'autre n'existe ni pour l'œil ni pour l'oreille.
 * `aside` : ce que l'ordinateur ajoute à côté du titre.
 */
export function Fold({ title, aside, summary, children, id }: { title: string; aside?: ReactNode; summary: ReactNode; children: ReactNode; id?: string }) {
  const [open, setOpen] = useState(false);
  const body = useId();
  return (
    <section id={id} className={styles.fold} data-open={open || undefined}>
      <h2 className={styles.title}>
        {title}
        {aside ? <small> {aside}</small> : null}
      </h2>
      <h2 className={styles.toggle}>
        <button type="button" aria-expanded={open} aria-controls={body} onClick={() => setOpen(!open)}>
          <span className={styles.name}>{title}</span>
          <span className={styles.summary}>{summary}</span>
          <Icon name="down" small className={styles.arrow} />
        </button>
      </h2>
      <div id={body} className={styles.body}>
        {children}
      </div>
    </section>
  );
}
