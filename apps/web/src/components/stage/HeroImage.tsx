'use client';

import type { CSSProperties } from 'react';

/** Image d'un pixel transparent : ce que reçoit un écran où la scène n'est pas montrée. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/** Largeur (px) à partir de laquelle une scène réservée aux grands écrans est montrée. */
const WIDE = 1000;

/**
 * Grande image de haut de page, demandée en priorité par la page ouverte.
 *
 * C'est un composant navigateur pour une seule raison : React annonce les images des composants serveur dès qu'il
 * prépare une page. Chaque lien visible téléchargeait donc les illustrations de sa cible, 2,2 Mo sur l'accueil.
 */
export function HeroImage({
  src,
  size,
  priority = false,
  wide = false,
  className,
  style,
}: {
  src: string;
  size: number;
  priority?: boolean;
  /** La scène n'existe que sur grand écran : ailleurs, rien n'est téléchargé. */
  wide?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const image = (
    <img
      src={wide ? BLANK : src}
      alt=""
      width={size}
      height={size}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      className={className}
      style={style}
    />
  );
  if (!wide) return image;
  return (
    <picture>
      <source media={`(min-width: ${WIDE}px)`} srcSet={src} />
      {image}
    </picture>
  );
}
