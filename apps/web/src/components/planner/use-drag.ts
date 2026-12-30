import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

/** Déplacement (pixels CSS) à partir duquel un appui devient un glissement. */
const SLOP = 6;

/** Ce qu'on tient, d'où il part, la case survolée ; `finger` : au doigt, qui cache ce qu'il touche. */
export type Drag<G> = { grab: G; x: number; y: number; over: number | null; finger: boolean };

const cellAt = (x: number, y: number) => {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell]');
  return cell ? Number(cell.dataset.cell) : null;
};

/**
 * Glisser-déposer à la souris, au stylet et au doigt (le glisser-déposer du navigateur ignore le doigt). `onDrop`
 * reçoit la case d'arrivée, ou null hors du plateau. Échap annule. Un appui sans mouvement reste un clic.
 */
export function useDrag<G>(onDrop: (grab: G, over: number | null) => void) {
  const [drag, setDrag] = useState<Drag<G> | null>(null);
  const drop = useRef(onDrop);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => {
    drop.current = onDrop;
  });
  useEffect(() => () => release.current?.(), []);

  const start = (grab: G, event: ReactPointerEvent) => {
    if (event.button !== 0 || !event.isPrimary) return;
    release.current?.();
    const { pointerId, clientX, clientY } = event;
    const finger = event.pointerType === 'touch';
    const listeners = new AbortController();
    let live = false;

    const end = () => {
      listeners.abort();
      release.current = null;
      setDrag(null);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!live && Math.hypot(e.clientX - clientX, e.clientY - clientY) < SLOP) return;
      const over = cellAt(e.clientX, e.clientY);
      if (!live) {
        live = true;
        setDrag({ grab, x: e.clientX, y: e.clientY, over, finger });
      } else {
        setDrag((now) => (now && now.over !== over ? { ...now, over } : now));
      }
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (live) {
        // Le clic que le navigateur envoie au lâcher n'est pas un choix : on l'avale.
        const swallow = (click: MouseEvent) => {
          click.preventDefault();
          click.stopPropagation();
        };
        window.addEventListener('click', swallow, { capture: true, once: true });
        window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
        drop.current(grab, cellAt(e.clientX, e.clientY));
      }
      end();
    };
    const { signal } = listeners;
    window.addEventListener('pointermove', onMove, { signal });
    window.addEventListener('pointerup', onUp, { signal });
    window.addEventListener('pointercancel', end, { signal });
    window.addEventListener('blur', end, { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && live) end();
      },
      { signal },
    );
    release.current = end;
  };

  return { drag, start };
}
