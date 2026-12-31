import { useEffectEvent, useLayoutEffect } from 'react';

/** Une touche seule, hors d'un champ et d'une fenêtre ouverte, que personne n'a déjà prise : elle peut servir de raccourci. */
export const isFree = (event: KeyboardEvent) =>
  !event.defaultPrevented &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !document.querySelector('dialog[open]') &&
  !(event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'));

/**
 * Écoute le clavier tant que la page est à l'écran. Next garde la page quittée, cachée, dans le document : l'écoute doit
 * partir dans le même geste que l'affichage (useLayoutEffect), sinon une touche tapée vite est prise par l'ancienne page.
 */
export function useKeys(onKey: (event: KeyboardEvent) => void) {
  const handle = useEffectEvent(onKey);
  useLayoutEffect(() => {
    const listen = (event: KeyboardEvent) => handle(event);
    document.addEventListener('keydown', listen);
    return () => document.removeEventListener('keydown', listen);
  }, []);
}
