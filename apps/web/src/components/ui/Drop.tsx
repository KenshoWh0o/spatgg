'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import styles from './Drop.module.css';

/**
 * Un bouton qui ouvre quelques actions sous lui. Elles se referment quand on en choisit une, quand on touche ailleurs,
 * quand le clavier en sort, et avec Échap.
 */
export function Drop({ face, className, children }: { face: ReactNode; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  /** Referme ; le clavier, s'il était dedans, revient au bouton. */
  const close = () => {
    if (box.current?.contains(document.activeElement)) button.current?.focus();
    setOpen(false);
  };
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => box.current?.contains(event.target as Node) || setOpen(false);
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div
      ref={box}
      className={styles.drop}
      onKeyDown={(event) => event.key === 'Escape' && open && close()}
      onBlur={(event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <button ref={button} type="button" className={className} aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}>
        {face}
      </button>
      <div id={panel} className={styles.panel} hidden={!open} onClick={(event) => (event.target as Element).closest('a, button') && close()}>
        {children}
      </div>
    </div>
  );
}
