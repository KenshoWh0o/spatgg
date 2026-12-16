/** Données du set telles que le site les lit (fichier data/current.json, généré par `pnpm data:import`). */

export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export type Localized = Record<Locale, string>;

/**
 * Statut d'une information, affiché tel quel quand il n'est pas « officiel ».
 * - official : donnée publiée par Riot (Data Dragon, notes de patch).
 * - derived : calculée par spatgg à partir de données Riot (parties de l'API).
 * - community : publiée par des tiers (CommunityDragon, outils communautaires), non confirmée par Riot.
 * - unknown : inconnue à ce jour.
 */
export type Status = 'official' | 'derived' | 'community' | 'unknown';

export type Source = { label: string; url: string; status: Status; checkedAt: string };

/**
 * Notes de patch officielles de Riot (dates au format AAAA-MM-JJ).
 * - published : date de publication des notes (horodatage de l'article de Riot), qui précède en général
 *   la mise en ligne du patch ; Riot ne l'écrit pas dans l'article.
 * - updates : mises à jour de mi-patch, d'après les intertitres datés en tête des notes.
 * - newer : patch suivant déjà publié par Riot, quand les données du site portent encore sur ce patch-ci.
 */
export type PatchNotes = {
  published: string;
  updates: string[];
  url: Localized;
  checkedAt: string;
  newer?: { patch: string; published: string; url: Localized };
};

/**
 * Palier d'un trait. `minUnits` est le seuil retenu ; si `exact` est faux, le seuil réel est quelque part
 * dans `range` (les parties observées ne permettent pas de trancher).
 */
export type TraitTier = { minUnits: number; style: number; exact: boolean; range: [number, number] };

export type Trait = {
  id: string;
  name: Localized;
  icon: string;
  /** Trait propre à un seul champion (« UniqueTrait » dans les fichiers de Riot). */
  unique: boolean;
  /** Paliers déduits des parties : nombre d'unités minimum et style (1 bronze → 4+ prismatique). */
  tiers: TraitTier[];
  /** Nombre total de paliers annoncé par l'API (tier_total), même si tous n'ont pas été observés. */
  tierTotal: number | null;
  tiersStatus: Status;
  /** Vrai si le trait compte les niveaux d'étoiles (K/DA) au lieu du nombre de champions. */
  countsStars: boolean;
  /** Vrai si le trait change de champions à chaque partie (Collab). */
  variable: boolean;
  /** Précision affichée avec le trait (règle particulière, palier incertain…). */
  note: Localized | null;
};

export type Champion = {
  id: string;
  name: Localized;
  cost: number;
  traits: string[];
  traitsStatus: Status;
  icon: string;
  splash: string;
  /** Illustration carrée haute définition (fichiers du client via CommunityDragon), si connue. */
  art: string | null;
  /** Formes successives (Séraphine) : le champion n'a qu'un de ces traits à la fois. */
  forms: string[];
  /** Identifiant du planificateur d'équipe du jeu (null si inconnu). */
  plannerCode: number | null;
  plannerCodeStatus: Status;
  unlockable: boolean;
};

export type ItemKind = 'component' | 'standard' | 'emblem' | 'radiant' | 'artifact' | 'other';

export type Item = {
  id: string;
  name: Localized;
  icon: string;
  kind: ItemKind;
  /** Les deux composants, si la recette est connue. */
  recipe: [string, string] | null;
  recipeStatus: Status;
  /** Pour un emblème : le trait qu'il donne. */
  trait: string | null;
  /** Effet de l'objet (texte du jeu, source communautaire), null si inconnu. */
  description: Localized | null;
  descriptionStatus: Status;
  /** Emblème « insaisissable » : ne se fabrique pas (obtenu autrement). */
  elusive: boolean;
};

export type Augment = { id: string; name: Localized; description: Localized; icon: string };

export type Encounter = {
  id: string;
  name: Localized;
  /** Effet (texte du jeu), s'il a pu être rattaché à la rencontre. */
  description: Localized | null;
  /** Phrase d'annonce dite par le champion qui présente la rencontre. */
  announcement: Localized | null;
  /** Champion qui présente la rencontre (déduit de la phrase d'annonce). */
  host: string | null;
  textStatus: Status;
};

export type UnlockCondition = { description: Localized; requiredValue: number };
export type Unlock = {
  champion: string;
  requiredPlayerLevel: number;
  conditions: UnlockCondition[];
};

export type ShopLevel = { level: number; odds: [number, number, number, number, number] };

export type ShopRules = {
  /** Probabilités (en %) d'un coût 1 à 5 par case de boutique, selon le niveau du joueur. */
  levels: ShopLevel[];
  oddsStatus: Status;
  /** Nombre d'exemplaires de chaque champion selon son coût. */
  copiesPerChampion: Record<string, number>;
  copiesStatus: Status;
  /** XP pour passer au niveau suivant (clé = niveau actuel). */
  xpToNext: Record<string, number>;
  xpStatus: Status;
  notes: Localized[];
  sources: Source[];
};

export type GameData = {
  meta: {
    /** Patch du jeu (ex. « 19.1 »). */
    patch: string;
    /** Notes de patch officielles : date de sortie, mises à jour en cours de patch, page Riot par langue. */
    patchNotes: PatchNotes;
    set: number;
    setName: Localized;
    setCoreName: string;
    ddragonVersion: string;
    generatedAt: string;
    sources: Source[];
  };
  champions: Champion[];
  traits: Trait[];
  items: Item[];
  augments: Augment[];
  encounters: Encounter[];
  unlocks: Unlock[];
  shop: ShopRules;
  teamPlanner: {
    version: string;
    setCoreName: string;
    slots: number;
    status: Status;
    note: Localized;
    sources: Source[];
  };
  /** Statistiques de l'échantillon de parties qui a servi à déduire traits et paliers. */
  sample: { matches: number; boards: number; from: string | null; to: string | null; agreement: number } | null;
};
