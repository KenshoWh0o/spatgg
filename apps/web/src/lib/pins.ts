/** Compos épinglées, gardées sur l'appareil (localStorage). Toutes les listes ouvertes se mettent à jour ensemble. */
import { useSyncExternalStore } from 'react';

const KEY = 'spatgg:pins';
const EVENT = 'spatgg:pins';
const EMPTY: string[] = [];
let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Stockage refusé (navigation privée stricte) : aucune épingle, le reste marche.
  }
  if (raw === cache.raw) return cache.value;
  let value = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    if (Array.isArray(parsed)) value = parsed.filter((x): x is string => typeof x === 'string');
  } catch {
    // Valeur illisible : on repart de zéro.
  }
  cache = { raw, value };
  return value;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export const usePins = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function togglePin(id: string) {
  const pins = read();
  const next = pins.includes(id) ? pins.filter((x) => x !== id) : [...pins, id];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Stockage refusé : l'épingle ne tient pas, rien ne casse.
  }
  window.dispatchEvent(new Event(EVENT));
}
