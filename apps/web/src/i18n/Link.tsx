'use client';

import { useLinkStatus } from 'next/link';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { preload } from 'react-dom';
import { navigation } from './base';

const Base = navigation.Link;
/** Une souris qui ne fait que passer ne prépare rien : il faut qu'elle s'arrête un instant (millisecondes). */
const PAUSE = 65;

/** Repère invisible : tant qu'il est dans la page, le rail de LED sous l'en-tête s'allume (SiteHeader). */
export function NavPending() {
  return <i hidden data-nav-pending="" />;
}
function Pending() {
  return useLinkStatus().pending ? <NavPending /> : null;
}

/**
 * Le lien de tout le site. Dès qu'on le vise (survol, doigt posé, clavier), la page d'en face se prépare en entier :
 * au clic, elle est souvent déjà là. Avant ça, une longue liste ne charge rien (`prefetch={false}`).
 * `art` : la grande illustration de cette page, chargée au même moment pour que l'enchaînement soit fluide.
 */
export function Link({
  prefetch,
  art,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  children,
  ...props
}: ComponentProps<typeof Base> & { art?: string }) {
  const [aimed, setAimed] = useState(false);
  const pause = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  const aim = () => {
    setAimed(true);
    if (art) preload(art, { as: 'image', fetchPriority: 'high' });
  };
  return (
    <Base
      {...props}
      // Un lien qui change de langue ne se prépare pas : next-intl ne le permet pas.
      prefetch={aimed && !props.locale ? true : prefetch}
      onPointerEnter={(event) => {
        window.clearTimeout(pause.current);
        if (event.pointerType === 'mouse') pause.current = window.setTimeout(aim, PAUSE);
        else aim();
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        window.clearTimeout(pause.current);
        onPointerLeave?.(event);
      }}
      onFocus={(event) => {
        aim();
        onFocus?.(event);
      }}
    >
      {children}
      <Pending />
    </Base>
  );
}
