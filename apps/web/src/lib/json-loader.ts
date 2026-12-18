/**
 * Fichier JSON du site chargé dans le navigateur (données prérendues, servies comme un fichier statique).
 * Un seul téléchargement par adresse tant qu'il réussit ; un échec n'est pas gardé, l'appel suivant réessaie.
 */
const pending = new Map<string, Promise<unknown>>();

export function loadJson<T>(url: string): Promise<T> {
  const known = pending.get(url);
  if (known) return known as Promise<T>;
  const request = fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url} : HTTP ${response.status}`);
    return response.json() as Promise<T>;
  });
  pending.set(url, request);
  request.catch(() => {
    if (pending.get(url) === request) pending.delete(url);
  });
  return request;
}
