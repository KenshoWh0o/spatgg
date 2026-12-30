/** Cadrage des illustrations carrées du jeu dans une tranche : le visage reste visible, quel que soit le format. */
export type Focus = [x: number, y: number, size: number];

/** `object-position` (en %) pour une tranche de format `ratio` = largeur / hauteur, remplie par `object-fit: cover`. */
export function focusPosition([fx, fy]: Focus, ratio: number): { x: number; y: number } {
  const along = (center: number, visible: number) =>
    visible >= 1 ? 50 : Math.round(Math.min(Math.max((center - visible / 2) / (1 - visible), 0), 1) * 100);
  return { x: along(fx, Math.min(ratio, 1)), y: along(fy, Math.min(1 / ratio, 1)) };
}

/** De la vignette d'un champion (256 px) à son illustration de tête de page (512 px). */
export const fullArt = (small: string): string => small.replace('/art-small/', '/art/');
