'use client';

import { useLinkStatus } from 'next/link';
import { useState, type ComponentProps } from 'react';
import { navigation } from './base';

const Base = navigation.Link;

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
 */
export function Link({ prefetch, onPointerEnter, onFocus, children, ...props }: ComponentProps<typeof Base>) {
  const [aimed, setAimed] = useState(false);
  return (
    <Base
      {...props}
      // Un lien qui change de langue ne se prépare pas : next-intl ne le permet pas.
      prefetch={aimed && !props.locale ? true : prefetch}
      onPointerEnter={(event) => {
        setAimed(true);
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        setAimed(true);
        onFocus?.(event);
      }}
    >
      {children}
      <Pending />
    </Base>
  );
}
