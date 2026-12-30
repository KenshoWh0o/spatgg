/** Un filtre ou un tri que l'appareil retient d'une visite à l'autre (localStorage). */
import { useCallback, useSyncExternalStore } from 'react';

const EVENT = 'spatgg:choix';
const keyOf = (name: string) => `spatgg:choix:${name}`;

/** Le choix retenu s'il est toujours proposé, sinon celui de départ. */
export const pick = <T extends string>(stored: string | null, allowed: readonly T[], initial: T): T =>
  allowed.find((value) => value === stored) ?? initial;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Retient un choix, et prévient les filtres déjà à l'écran. Un lien s'en sert pour ouvrir une page déjà filtrée. */
export function remember(name: string, value: string) {
  try {
    window.localStorage.setItem(keyOf(name), value);
  } catch {
    // Stockage refusé : rien à retenir.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Un texte que l'appareil retient ; null tant qu'il n'y en a pas, et sur la page du serveur. */
export function useStored(name: string): [string | null, (value: string) => void] {
  const stored = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(keyOf(name));
      } catch {
        // Stockage refusé : le choix ne vaut que pour cette page.
        return null;
      }
    },
    () => null,
  );
  return [stored, useCallback((value: string) => remember(name, value), [name])];
}

/** Comme useState, mais retenu. La page du serveur montre le choix de départ, le navigateur reprend le sien ensuite. */
export function useRemembered<T extends string>(name: string, allowed: readonly T[], initial: T): [T, (value: T) => void] {
  const [stored, set] = useStored(name);
  return [pick(stored, allowed, initial), set];
}
