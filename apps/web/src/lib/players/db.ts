/**
 * Lecture de la base des joueurs (Supabase) et demande de mise à jour depuis Riot. Aucune panne ne lève d'erreur :
 * la page doit pouvoir dire calmement que la base ne répond pas.
 */
import type { RefreshResult } from '@spatgg/players';
import { unstable_rethrow } from 'next/navigation';
import type { RiotId } from './address';
import type { Coverage, FoundPlayer, Lobby, PlayerProfile, TopPlayer } from './types';

export type { RefreshResult };
export type Answer<T> = { ok: true; data: T } | { ok: false };
export type PlayersDb = ReturnType<typeof playersDb>;

/** Une mise à jour lit jusqu'à vingt parties chez Riot : elle a droit à plus de temps qu'une lecture. */
const PATIENCE = { read: 6_000, refresh: 40_000 };

export function playersDb({ url, key, patience }: { url: string; key: string; patience?: number }) {
  const post = (path: string, body: object, wait: number) =>
    fetch(`${url}${path}`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(patience ?? wait),
    });

  async function read<T>(name: string, args: object = {}): Promise<Answer<T>> {
    try {
      const response = await post(`/rest/v1/rpc/${name}`, args, PATIENCE.read);
      return response.ok ? { ok: true, data: (await response.json()) as T } : { ok: false };
    } catch (error) {
      // Signaux internes de Next.js (rendu à la demande) : à laisser passer.
      unstable_rethrow(error);
      return { ok: false };
    }
  }

  return {
    search: (q: string) => read<FoundPlayer[]>('search_players', { q }),
    profile: ({ name, tag }: RiotId, take: number) =>
      read<PlayerProfile | null>('player_profile', { riot_name: name, riot_tag: tag, take }),
    lobby: (id: string) => read<Lobby | null>('match_lobby', { match_id: id }),
    top: (games: number, take: number) => read<TopPlayer[]>('top_players', { min_games: games, take }),
    coverage: () => read<Coverage>('coverage'),
    /** Demande à la fonction Edge `player`, seule à détenir la clé Riot, d'aller chercher les parties qui manquent. */
    async refresh({ name, tag }: RiotId): Promise<RefreshResult> {
      try {
        const response = await post('/functions/v1/player', { name, tag }, PATIENCE.refresh);
        if (response.ok) return (await response.json()) as RefreshResult;
        // 404 : la fonction n'est pas en place, donc aucune liaison avec Riot.
        return { status: response.status === 404 ? 'key' : 'down' };
      } catch {
        return { status: 'down' };
      }
    },
  };
}
