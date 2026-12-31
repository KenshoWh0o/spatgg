'use client';

import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';

/** Ce qu'on éclaire : les unités d'un trait, ou les objets qu'un composant fait. */
export type LightKind = 'trait' | 'part';
export type LightOn = { kind: LightKind; key: string };
type Light = { on: LightOn | null; kept: LightOn | null; toggle: (light: LightOn) => void; hover: (light: LightOn | null) => void };

const Context = createContext<Light | null>(null);
const same = (a: LightOn | null, b: LightOn | null) => a?.kind === b?.kind && a?.key === b?.key;

/**
 * Une lumière pour toute la page : passer sur un trait ou un composant éclaire ce qui va avec, un clic ou un appui la
 * garde, un second la rend, Échap aussi. Une seule à la fois.
 */
export function LightProvider({ children }: { children: ReactNode }) {
  const [kept, setKept] = useState<LightOn | null>(null);
  const [over, setOver] = useState<LightOn | null>(null);
  /** Ce qu'on vient d'éteindre d'un clic : la souris posée dessus ne le rallume pas avant d'en être sortie. */
  const muted = useRef<LightOn | null>(null);

  // Avant les autres écoutes de la page (capture) : Échap éteint d'abord, il ne ramène à la liste qu'au second appui.
  useLayoutEffect(() => {
    if (!kept) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      setKept(null);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [kept]);

  const light = useMemo<Light>(
    () => ({
      on: over ?? kept,
      kept,
      toggle: (next) => {
        const off = same(kept, next);
        muted.current = off ? next : null;
        setOver(null);
        setKept(off ? null : next);
      },
      hover: (next) => {
        if (next && same(muted.current, next)) return;
        muted.current = null;
        setOver((before) => (same(before, next) ? before : next));
      },
    }),
    [over, kept],
  );
  return <Context value={light}>{children}</Context>;
}

export function useLight(): Light {
  const light = useContext(Context);
  if (!light) throw new Error('useLight demande un LightProvider');
  return light;
}

/**
 * Ce qu'il faut poser sur le bouton qui éclaire. Seule une souris qui bouge éclaire au passage : une page qui change sous
 * une souris immobile n'allume rien.
 */
export function useSwitch(light: LightOn) {
  const { kept, toggle, hover } = useLight();
  const mouse = (event: PointerEvent, next: LightOn | null) => {
    if (event.pointerType === 'mouse' && (next === null || event.movementX || event.movementY)) hover(next);
  };
  return {
    'aria-pressed': same(kept, light),
    onClick: () => toggle(light),
    onPointerMove: (event: PointerEvent) => mouse(event, light),
    onPointerLeave: (event: PointerEvent) => mouse(event, null),
  };
}
