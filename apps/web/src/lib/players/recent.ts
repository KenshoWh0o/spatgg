/** Joueurs suivis et joueurs regardés sur cet appareil : dans le navigateur seulement, jamais envoyés au serveur. */
import { useSyncExternalStore } from 'react';
import type { RiotId } from './address';

export type RecentPlayer = RiotId & {
  /** Ses dernières places, de la plus récente à la plus ancienne (5 au plus). */
  places: number[];
  /** Suivi : reste en tête de liste, et ne part pas avec les joueurs seulement vus. */
  followed?: boolean;
};

const KEY = 'spatgg:players';
const MAX = 6;
const same = (a: RiotId, b: RiotId) =>
  a.name.toLowerCase() === b.name.toLowerCase() && a.tag.toLowerCase() === b.tag.toLowerCase();

/** Les suivis d'abord, tous ; puis les derniers vus. */
const arrange = (list: RecentPlayer[]) => [...list.filter((p) => p.followed), ...list.filter((p) => !p.followed).slice(0, MAX)];

export function addRecent(list: RecentPlayer[], player: RecentPlayer): RecentPlayer[] {
  const followed = list.some((p) => p.followed && same(p, player));
  return arrange([followed ? { ...player, followed } : player, ...list.filter((p) => !same(p, player))]);
}

/** Suit un joueur, ou cesse de le suivre : il reste alors parmi les joueurs vus. */
export function toggleIn(list: RecentPlayer[], player: RecentPlayer): RecentPlayer[] {
  const { followed, ...known } = list.find((p) => same(p, player)) ?? player;
  return arrange([followed ? known : { ...known, followed: true }, ...list.filter((p) => !same(p, player))]);
}

/** Oublie les joueurs seulement vus. */
export const forget = (list: RecentPlayer[]) => list.filter((p) => p.followed);

/** Relit la mémoire du navigateur ; ce qui n'a pas la bonne forme est ignoré. */
export function readRecent(text: string | null): RecentPlayer[] {
  try {
    const list: unknown = JSON.parse(text ?? '[]');
    if (!Array.isArray(list)) return [];
    return list.flatMap((p: Partial<RecentPlayer> | null) =>
      p && typeof p.name === 'string' && typeof p.tag === 'string'
        ? [
            {
              name: p.name,
              tag: p.tag,
              places: Array.isArray(p.places) ? p.places.filter(Number.isInteger).slice(0, 5) : [],
              ...(p.followed === true && { followed: true }),
            },
          ]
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
export const forgetPlayers = () => write(forget(read()));
export const toggleFollow = (player: RecentPlayer) => write(toggleIn(read(), player));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const useRecentPlayers = () => useSyncExternalStore(subscribe, read, () => NONE);
export const useFollowed = (player: RiotId) => useRecentPlayers().some((p) => p.followed && same(p, player));
