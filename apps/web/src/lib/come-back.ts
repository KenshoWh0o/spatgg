import { useLayoutEffect } from 'react';

/** Revenir d'une fiche à sa liste : la même place, et la ligne quittée se retrouve d'un coup d'œil. */

type Span = { top: number; bottom: number };

/**
 * Où remettre la page, en pixels depuis son début. `y` : où elle en était ; `row` : la ligne à retrouver ; `view` : ce que
 * l'en-tête et la barre du bas laissent voir de l'écran. Une ligne qu'on n'y verrait pas en entier est ramenée au milieu.
 */
export function backTo(y: number, row: Span | null, view: Span): number {
  if (!row || (row.top - y >= view.top && row.bottom - y <= view.bottom)) return y;
  return Math.max(0, Math.round((row.top + row.bottom - view.top - view.bottom) / 2));
}

/** Le temps qu'une liste met à revenir, au plus (millisecondes). Au-delà, on est passé par une autre page. */
const SOON = 2000;
let list: { path: string; y: number } | null = null;
let sheet: { id: string; keys: boolean; at: number } | null = null;

/** À appeler au clic qui quitte une liste pour une fiche. */
export function leaveList() {
  list = { path: window.location.pathname, y: window.scrollY };
}

/** Pose sur une fiche ce qu'il faut pour la retrouver dans sa liste quand on la quitte. Sans `id`, elle n'a pas de liste. */
export function useSheetOf(id: string | undefined) {
  useLayoutEffect(() => {
    if (!id) return;
    let keys = false;
    const key = () => void (keys = true);
    const pointer = () => void (keys = false);
    document.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', pointer, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', pointer, true);
      sheet = { id, keys, at: performance.now() };
    };
  }, [id]);
}

/** La fiche d'où l'on arrive, dite une seule fois. `y` manque quand on n'était pas passé par cette liste. `keys` : au clavier. */
export function cameFrom(): { id: string; keys: boolean; y: number | null } | null {
  const from = sheet;
  sheet = null;
  if (!from || performance.now() - from.at > SOON) return null;
  return { id: from.id, keys: from.keys, y: list?.path === window.location.pathname ? list.y : null };
}
