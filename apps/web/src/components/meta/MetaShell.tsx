'use client';

import type { ReactNode } from 'react';
import { useSelectedLayoutSegment } from 'next/navigation';
import styles from './MetaShell.module.css';

/**
 * Maître et détail. Ordinateur : la liste à gauche, la fiche (ou la carte de la méta) à droite. Téléphone : la
 * liste sur /meta, la fiche seule sur /meta/[compo] ; les deux viennent du serveur, le CSS choisit.
 */
export function MetaShell({ list, children }: { list: ReactNode; children: ReactNode }) {
  const open = useSelectedLayoutSegment();
  return (
    <div className={styles.shell} data-open={open ? true : undefined}>
      <div className={styles.list}>{list}</div>
      <div className={styles.detail}>{children}</div>
    </div>
  );
}
