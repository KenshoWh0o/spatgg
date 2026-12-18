/** Catégories de la page Stats, dans l'ordre du cahier des charges et de la maquette : les objets d'abord (adresse /stats). */
export const CATEGORIES = ['items', 'champions', 'traits', 'emblems', 'unlocks'] as const;
export type Category = (typeof CATEGORIES)[number];
export const DEFAULT_CATEGORY: Category = 'items';

/** Adresse d'une catégorie : /stats pour la première, /stats/<catégorie> pour les autres. */
export const categoryHref = (c: Category) => (c === DEFAULT_CATEGORY ? '/stats' : `/stats/${c}`);
