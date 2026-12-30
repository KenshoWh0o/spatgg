/** Suggestions de joueurs dans le navigateur : la page parle au site, le site parle à la base. */
import { useEffect, useState } from 'react';
import type { FoundPlayer } from './types';

export type Suggestions = { query: string; status: 'idle' | 'loading' | 'ready' | 'error'; players: FoundPlayer[] };
const IDLE: Suggestions = { query: '', status: 'idle', players: [] };
/** Le temps que la frappe s'arrête avant de demander. */
const PAUSE = 160;

/** Joueurs connus dont le nom commence par `query` (2 signes au moins). `enabled` : faux tant que rien n'est ouvert. */
export function usePlayerSuggestions(query: string, enabled = true): Suggestions {
  const [state, setState] = useState<Suggestions>(IDLE);
  const q = query.trim();
  const active = enabled && [...q].length >= 2;
  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => {
      setState((s) => ({ ...s, status: 'loading' }));
      fetch(`/api/players/search?q=${encodeURIComponent(q)}`, { signal: abort.signal })
        .then((r) => (r.ok ? (r.json() as Promise<FoundPlayer[]>) : Promise.reject(new Error(String(r.status)))))
        .then(
          (players) => setState({ query: q, status: 'ready', players }),
          () => {
            if (!abort.signal.aborted) setState({ query: q, status: 'error', players: [] });
          },
        );
    }, PAUSE);
    return () => {
      window.clearTimeout(timer);
      abort.abort();
    };
  }, [q, active]);
  return active ? state : IDLE;
}
