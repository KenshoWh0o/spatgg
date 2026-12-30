import type { ReactNode } from 'react';
import { artView } from '@/lib/views';
import styles from './EmptyStage.module.css';
import { StageArt } from './StageArt';

/** Quelqu'un de seul, sur un mur de points sans image nette : page absente, joueur inconnu, base en pause. */
const LONELY = 'DA_Amumu19';

/** Une page qui n'a rien à montrer : ce qui se passe et quoi faire à gauche, une scène vide à droite. */
export function EmptyStage({ children }: { children: ReactNode }) {
  return (
    <div className={styles.empty}>
      <StageArt arts={[artView(LONELY)]} dots className={styles.art} />
      <div className={styles.text}>{children}</div>
    </div>
  );
}
