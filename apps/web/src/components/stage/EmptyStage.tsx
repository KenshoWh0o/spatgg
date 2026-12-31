import type { ReactNode } from 'react';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero, type Back } from '@/components/comp/SheetHero';
import { artView } from '@/lib/views';
import styles from './EmptyStage.module.css';

/** Quelqu'un de seul, dans la pénombre : page absente, joueur inconnu, base en pause. */
const LONELY = 'DA_Amumu19';

/** Une page qui n'a rien à montrer : ce qui se passe, quoi faire, et par où repartir. */
export function EmptyStage({ title, back, children }: { title: string; back: Back; children: ReactNode }) {
  return (
    <div className={styles.empty} data-sheet="">
      <SheetBar name={title} back={back} />
      <SheetHero arts={[artView(LONELY)]} back={back} title={title} />
      <div className={styles.text}>{children}</div>
    </div>
  );
}

/** Ses boutons, côte à côte s'il y a la place. */
export const Actions = ({ children }: { children: ReactNode }) => <div className={styles.actions}>{children}</div>;
