import type { Localized, PatchNotes } from '@spatgg/game-data';

/** Ce qu'affiche la carte du patch de l'accueil. */
export type PatchCard = {
  /** Patch annoncé : le plus récent dont Riot a publié les notes. */
  patch: string;
  url: Localized;
  /** Date de publication des notes par Riot (AAAA-MM-JJ). */
  published: string;
  /** Mises à jour de mi-patch du patch annoncé (AAAA-MM-JJ). */
  updates: string[];
  /** Patch sur lequel portent encore les stats du site, s'il est plus ancien que le patch annoncé ; sinon null. */
  statsPatch: string | null;
};

/**
 * Patch à annoncer : celui des données du site, ou le suivant si Riot en a déjà publié les notes (newer),
 * avec alors le patch des stats pour le dire à côté.
 */
export function patchCard(meta: { patch: string; patchNotes: PatchNotes }): PatchCard {
  const { newer, url, published, updates } = meta.patchNotes;
  return newer
    ? { patch: newer.patch, url: newer.url, published: newer.published, updates: [], statsPatch: meta.patch }
    : { patch: meta.patch, url, published, updates, statsPatch: null };
}

/**
 * Date AAAA-MM-JJ en toutes lettres (« 15 décembre »), lue en UTC pour ne pas changer de jour selon le fuseau.
 * En français, le premier du mois s'écrit « 1er » (Intl écrit « 1 »).
 */
export const patchDay = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .formatToParts(new Date(`${date}T00:00:00Z`))
    .map((p) => (p.type === 'day' && p.value === '1' && locale === 'fr' ? '1er' : p.value))
    .join('');
