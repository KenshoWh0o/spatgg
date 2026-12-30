/** Demande au site d'aller chercher un joueur chez Riot (dans le navigateur). Une panne de réseau vaut « Riot ne répond pas ». */
import type { RefreshResult } from '@spatgg/players';
import type { RiotId } from './address';

export type { RefreshResult };

export async function askRefresh({ name, tag }: RiotId): Promise<RefreshResult> {
  try {
    const response = await fetch('/api/players/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, tag }),
    });
    return response.ok || response.status === 400 ? ((await response.json()) as RefreshResult) : { status: 'down' };
  } catch {
    return { status: 'down' };
  }
}
