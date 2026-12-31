/** Largeur (en pixels) à partir de laquelle la mise en page est celle de l'ordinateur. Même valeur que la charte. */
export const WIDE = 1000;

export const isWide = () => window.matchMedia(`(min-width: ${WIDE}px)`).matches;

/** Vrai si l'appareil demande moins d'animations. */
export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
