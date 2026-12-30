/** Riot ID (« Nom#TAG ») et adresse d'un profil : /players/euw/Nom-TAG. Un tag n'a jamais de tiret, un nom peut. */
export type RiotId = { name: string; tag: string };

export const REGION = 'euw';

export const playerHref = ({ name, tag }: RiotId) =>
  `/players/${REGION}/${encodeURIComponent(name)}-${encodeURIComponent(tag)}`;

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    // Déjà décodé, avec un « % » dans le nom.
    return text;
  }
};

export function parsePlayerSlug(slug: string): RiotId | null {
  const text = decode(slug);
  const dash = text.lastIndexOf('-');
  const name = text.slice(0, dash).trim();
  const tag = text.slice(dash + 1).trim();
  return dash > 0 && name && tag ? { name, tag } : null;
}

/** Longueurs maximales d'un nom et d'un tag chez Riot. */
const NAME_MAX = 16;
const TAG_MAX = 5;

/** « Nom#TAG » tapé par le visiteur ; null s'il manque une partie ou si elle est trop longue. */
export function parseRiotId(text: string): RiotId | null {
  const hash = text.lastIndexOf('#');
  if (hash < 0) return null;
  const name = text.slice(0, hash).trim();
  const tag = text.slice(hash + 1).trim();
  if (!name || !tag || [...name].length > NAME_MAX || [...tag].length > TAG_MAX) return null;
  return { name, tag };
}

/** Un joueur donné dans une adresse (?a=), écrit « Nom#TAG » par un formulaire ou « Nom-TAG » par un lien. */
export function parseEither(text: string | string[] | undefined): RiotId | null {
  if (typeof text !== 'string') return null;
  return text.includes('#') ? parseRiotId(text) : parsePlayerSlug(text);
}
