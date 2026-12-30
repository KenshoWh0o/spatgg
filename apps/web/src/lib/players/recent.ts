/** Joueurs regardés sur cet appareil : dans le navigateur seulement, jamais envoyés au serveur. */
import { useSyncExternalStore } from 'react';
import type { RiotId } from './address';

export type RecentPlayer = RiotId & {
  /** Ses dernières places, de la plus récente à la plus ancienne (5 au plus). */
  places: number[];
};

const KEY = 'spatgg:players';
const MAX = 6;
const same = (a: RiotId, b: RiotId) =>
  a.name.toLowerCase() === b.name.toLowerCase() && a.tag.toLowerCase() === b.tag.toLowerCase();

export const addRecent = (list: RecentPlayer[], player: RecentPlayer): RecentPlayer[] =>
  [player, ...list.filter((p) => !same(p, player))].slice(0, MAX);

/** Relit la mémoire du navigateur ; ce qui n'a pas la bonne forme est ignoré. */
export function readRecent(text: string | null): RecentPlayer[] {
  try {
    const list: unknown = JSON.parse(text ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.flatMap((p: Partial<RecentPlayer> | null) =>
      p && typeof p.name === 'string' && typeof p.tag === 'string'
        ? [{ name: p.name, tag: p.tag, places: Array.isArray(p.places) ? p.places.filter(Number.isInteger).slice(0, 5) : [] }]
        : [],
    );
  } catch {
    return [];
  }
}

const NONE: RecentPlayer[] = [];
let memory: { text: string | null; list: RecentPlayer[] } = { text: null, list: NONE };
const listeners = new Set<() => void>();

const read = (): RecentPlayer[] => {
  let text: string | null = null;
  try {
    text = window.localStorage.getItem(KEY);
  } catch {
    // Mémoire du navigateur refusée : rien à montrer.
  }
  if (text !== memory.text) memory = { text, list: readRecent(text) };
  return memory.list;
};

const write = (list: RecentPlayer[]) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Mémoire refusée ou pleine : la page marche sans.
  }
  listeners.forEach((listener) => listener());
};

export const rememberPlayer = (player: RecentPlayer) => write(addRecent(read(), { ...player, places: player.places.slice(0, 5) }));
export const forgetPlayers = () => write([]);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const useRecentPlayers = () => useSyncExternalStore(subscribe, read, () => NONE);
