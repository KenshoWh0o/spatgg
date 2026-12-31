import { useSyncExternalStore } from 'react';

/** Largeur (en pixels) à partir de laquelle la mise en page est celle de l'ordinateur. Même valeur que la charte. */
export const WIDE = 1000;

const wide = () => window.matchMedia(`(min-width: ${WIDE}px)`);
export const isWide = () => wide().matches;

const onWide = (change: () => void) => {
  const media = wide();
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
};
/** Suit la largeur de l'écran. À réserver à ce que le CSS ne sait pas faire ; le serveur répond « ordinateur ». */
export const useWide = () => useSyncExternalStore(onWide, isWide, () => true);

/** Vrai si l'appareil demande moins d'animations. */
export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
