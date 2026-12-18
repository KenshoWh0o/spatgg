/**
 * Événements de la page Méta, envoyés sur document entre la recherche (MetaSearch) et les tiers bas chargés à
 * la demande (LowTiers).
 */

/** La recherche a changé ; detail : le texte saisi, tel quel. */
export const META_SEARCH_EVENT = 'spatgg:meta-search';

/** Des lignes viennent d'être ajoutées à la liste : la recherche recompte ce qu'elle trouve. */
export const META_ROWS_EVENT = 'spatgg:meta-rows';
