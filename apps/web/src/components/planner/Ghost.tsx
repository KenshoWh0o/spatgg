'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './Ghost.module.css';

/** Ce qu'on tient, sous le doigt ou la souris. Il se déplace seul : la page n'est pas recalculée à chaque pixel. */
export function Ghost({
  x,
  y,
  finger,
  leaving,
  children,
}: {
  x: number;
  y: number;
  finger: boolean;
  leaving: boolean;
  children: ReactNode;
}) {
  const ghost = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const move = (left: number, top: number) => {
      ghost.current?.style.setProperty('translate', `${left}px ${top}px`);
    };
    move(x, y);
    const onMove = (e: PointerEvent) => move(e.clientX, e.clientY);
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [x, y]);
  return (
    <span ref={ghost} className={styles.ghost} data-finger={finger || undefined} data-leaving={leaving || undefined} aria-hidden="true">
      {children}
    </span>
  );
}
