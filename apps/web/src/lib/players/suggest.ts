/** Suggestions de joueurs dans le navigateur : la page parle au site, le site parle à la base. */
import { useEffect, useMemo, useState } from 'react';
import { fits } from './target';
import type { FoundPlayer } from './types';

export type Suggestions = { query: string; status: 'idle' | 'loading' | 'ready' | 'error'; players: FoundPlayer[] };
const IDLE: Suggestions = { query: '', status: 'idle', players: [] };
/** Le temps que la frappe s'arrête avant de demander. */
const PAUSE = 160;

/** Joueurs connus dont le nom commence par `q`. Échoue si la base ne répond pas. */
export async function searchPlayers(q: string, signal?: AbortSignal): Promise<FoundPlayer[]> {
  const response = await fetch(`/api/players/search?q=${encodeURIComponent(q)}`, { signal });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

/** Les mêmes, demandés pendant la frappe (2 signes au moins). `enabled` : faux tant que rien n'est ouvert. */
export function usePlayerSuggestions(query: string, enabled = true): Suggestions {
  const [answer, setAnswer] = useState<Suggestions>(IDLE);
  const q = query.trim();
  const active = enabled && [...q].length >= 2;
  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => {
      searchPlayers(q, abort.signal).then(
        (players) => setAnswer({ query: q, status: 'ready', players }),
        () => {
          if (!abort.signal.aborted) setAnswer({ query: q, status: 'error', players: [] });
        },
      );
    }, PAUSE);
    return () => {
      window.clearTimeout(timer);
      abort.abort();
    };
  }, [q, active]);
  return useMemo(() => {
    if (!active) return IDLE;
    if (answer.query === q) return answer;
    // En attendant la réponse, on ne garde de la précédente que les joueurs qui répondent aussi à ce texte.
    return { query: q, status: 'loading', players: answer.players.filter((player) => fits(player, q)) };
  }, [active, answer, q]);
}
