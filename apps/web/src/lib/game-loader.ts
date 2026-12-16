/**
 * Chargement, dans le navigateur, des données de la palette et des infobulles (/api/game/[locale]).
 * Un seul téléchargement par langue tant qu'il réussit ; un échec n'est pas gardé, l'appel suivant réessaie.
 */
import type { ClientGame } from './client-game';

const pending = new Map<string, Promise<ClientGame>>();

export function loadClientGame(locale: string): Promise<ClientGame> {
  const known = pending.get(locale);
  if (known) return known;
  const request = fetch(`/api/game/${locale}`).then((response) => {
    if (!response.ok) throw new Error(`Données du jeu indisponibles (HTTP ${response.status})`);
    return response.json() as Promise<ClientGame>;
  });
  pending.set(locale, request);
  request.catch(() => {
    if (pending.get(locale) === request) pending.delete(locale);
  });
  return request;
}
