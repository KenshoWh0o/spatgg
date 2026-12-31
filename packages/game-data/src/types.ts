/** Données du set telles que le site les lit (fichier data/current.json, généré par `pnpm data:import`). */
import type { AugmentTier, ItemStat, LocalizedRich } from './cdragon';
import type { PatchChange, PatchEntries, PatchExtra } from './patch-diff';
import type { AugmentSequence } from './rules';

export type { AugmentTier, ItemStat, ItemStatKey, LocalizedRich, Rich, Tone } from './cdragon';
export type { AugmentSequence } from './rules';
export type { Change, Direction, DiffKind, LocalizedDiff, PatchChange, PatchExtra, RichDiff, StatKey } from './patch-diff';

export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export type Localized = Record<Locale, string>;

/**
 * Statut d'une information, affiché tel quel quand il n'est pas « officiel ».
 * - official : donnée publiée par Riot (Data Dragon, notes de patch).
 * - files : lue dans les fichiers du jeu (export de CommunityDragon) ; Riot ne la publie pas ailleurs.
 * - derived : calculée par spatgg à partir de données Riot (parties de l'API).
 * - community : publiée par des tiers (CommunityDragon, outils communautaires), non confirmée par Riot.
 * - unknown : inconnue à ce jour.
 */
export type Status = 'official' | 'files' | 'derived' | 'community' | 'unknown';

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
  /** Effet du trait (texte du jeu) : phrase commune, puis une ligne par palier. */
  text: LocalizedRich | null;
  rows: { min: number; text: LocalizedRich }[];
};

export type Champion = {
  id: string;
  name: Localized;
  cost: number;
  traits: string[];
  traitsStatus: Status;
  /** Portrait serré (planificateur d'équipe du jeu), 128 px. */
  icon: string;
  /** Illustration carrée officielle, 512 px, et sa version de 256 px. */
  art: string;
  artSmall: string;
  /** Place du visage dans l'illustration : centre (x, y) et côté, en part de l'image. */
  focus: [number, number, number];
  /** Le visage découpé : bande de 400 × 160 (tableau) et hexagone de 192 × 222 (téléphone). */
  strip: string;
  hex: string;
  /** Cadre de l'hexagone dans l'illustration : gauche, haut, largeur, en parts de l'image. */
  cut: [number, number, number];
  /** Couleur de lumière du champion, tirée de son illustration (« #RRVVBB »). */
  glow: string;
  /** Rôle donné par le jeu : « ADCarry », « APTank »… */
  role: string | null;
  /** Portée d'attaque, en hexagones. */
  range: number;
  /** Mana de départ, mana à atteindre pour lancer le sort. */
  mana: [number, number];
  /** Statistiques à 1 étoile ; PV inconnus (null) pour quelques champions, absents des fichiers. */
  stats: { hp: number | null; ad: number; as: number; armor: number; mr: number };
  ability: { name: Localized; text: LocalizedRich; icon: string } | null;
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
  /** Effet de l'objet (texte du jeu), null si inconnu. */
  text: LocalizedRich | null;
  /** Statistiques de base (« +35 % AD »). */
  stats: ItemStat[];
  textStatus: Status;
  /** Emblème « insaisissable » : ne se fabrique pas (obtenu autrement). */
  elusive: boolean;
};

export type Augment = {
  id: string;
  name: Localized;
  text: LocalizedRich;
  /** Icône en masque (à teinter selon le rang). */
  icon: string;
  tier: AugmentTier | null;
  /** Traits du set auxquels l'augment est lié. */
  traits: string[];
  /** Vrai si l'augment est dans les fichiers de Riot sans être proposé dans ce patch. */
  upcoming: boolean;
};

/** Ce qu'un patch change en dehors des champions, traits, objets et augments. */
export type PatchSystem = {
  name: Localized;
  /** Rencontre concernée, s'il s'agit d'une rencontre. */
  encounter?: string;
  why?: Localized;
  extra: PatchExtra[];
};

/**
 * Notes de patch de Riot, lues et reformulées par nous (overrides/patches/<patch>.json).
 * Sans `changes`, le patch se lit en comparant les deux exports du jeu.
 */
export type PatchFile = PatchNotes & {
  patch: string;
  previous: string;
  /** D'où viennent les valeurs, et ce qui a été laissé de côté (pour qui met le fichier à jour). */
  about?: Localized;
  /** Ce que Riot cherche avec ce patch. */
  aim?: Localized;
  system?: PatchSystem[];
  changes?: PatchEntries;
  /** Patch suivant annoncé par Riot, avec la date prévue. */
  next?: { patch: string; expected: string };
};

/** Ce qui change entre deux versions du jeu (fichier data/patches.json). */
export type PatchDiff = {
  from: string;
  to: string;
  changes: PatchChange[];
  /** Notes officielles ; absentes tant que le patch n'est que sur le serveur de test. */
  notes?: PatchNotes & { aim?: Localized };
  /** Date prévue par Riot, pour un patch à venir. */
  expected?: string;
  system?: PatchSystem[];
};
export type PatchData = {
  generatedAt: string;
  current: PatchDiff;
  /** Prochain patch, lu sur le serveur de test : provisoire. */
  next: PatchDiff | null;
  /** Patchs terminés, du plus récent au plus ancien. */
  past?: PatchDiff[];
};

export type Encounter = {
  id: string;
  name: Localized;
  /** Effet, tel que le jeu l'écrit. */
  text: Localized;
  /** Champion du set qui présente la rencontre, s'il y en a un. */
  host: string | null;
  /** Chance d'être tirée en début de partie (0 à 1). */
  chance: number | null;
};

export type UnlockCondition = { description: Localized; requiredValue: number };
export type Unlock = {
  champion: string;
  requiredPlayerLevel: number;
  conditions: UnlockCondition[];
  /** Vrai s'il faut toutes les conditions ; faux si une seule suffit. */
  every: boolean;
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
  /** Suites de rangs possibles pour les trois augments d'une partie, avec leur poids de tirage. */
  augmentTiers: AugmentSequence[];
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
