/** Types du moteur de stats : parties d'entrée (API Riot, champs utiles) et fichier de stats produit. */

/** Ce que le moteur lit d'une partie TFT (match-v1). Les identifiants de joueurs ne sont jamais lus. */
export type RawUnit = { character_id: string; itemNames: string[]; tier: number };
export type RawTrait = { name: string; num_units: number; style: number; tier_current: number };
export type RawParticipant = {
  placement: number;
  level: number;
  last_round: number;
  units: RawUnit[];
  traits: RawTrait[];
};
export type RawMatch = {
  metadata: { match_id: string };
  info: {
    game_datetime: number;
    queue_id: number;
    tft_set_number: number;
    participants: RawParticipant[];
  };
};

/** Plateau final d'un joueur, nettoyé. */
export type BoardUnit = {
  id: string;
  cost: number;
  star: number;
  items: string[];
  /** Objets complets (standard, radieux, artefacts). */
  completed: number;
  /** Parmi eux, objets offensifs (voir itemRole) : sert à reconnaître le carry, pas un tank. */
  offensive: number;
};
export type BoardTrait = { id: string; units: number; style: number; unique: boolean };
export type Board = {
  placement: number;
  level: number;
  lastRound: number;
  units: BoardUnit[];
  traits: BoardTrait[];
  /** Traits donnés par les emblèmes du plateau (un par emblème porté). */
  emblems: { item: string; trait: string | null; holder: string }[];
};

/** Résultat agrégé d'un ensemble de plateaux. */
export type Agg = {
  /** Nombre de plateaux. */
  n: number;
  /** Place moyenne (1 = première). */
  avg: number;
  /** Part de plateaux dans les 4 premiers (0 à 1). */
  top4: number;
  /** Part de premières places (0 à 1). */
  win: number;
  /** Part de tous les plateaux de l'échantillon (0 à 1). */
  pick: number;
};

export type UnitStats = Agg & {
  id: string;
  cost: number;
  byStar: Record<'1' | '2' | '3', Agg | null>;
  items: (Agg & { id: string })[];
};
export type ItemStats = Agg & { id: string; holders: (Agg & { id: string })[] };
export type TraitStats = { id: string; tiers: (Agg & { units: number; style: number })[] };

export type CompUnit = {
  id: string;
  /** Part des plateaux de la compo qui ont cette unité (0 à 1). */
  freq: number;
  /** Place moyenne quand l'unité est présente. */
  avg: number;
  /** Part de ces plateaux où l'unité est 3 étoiles. */
  threeStar: number;
  /** Objets complets les plus portés par l'unité dans la compo. */
  items: (Agg & { id: string })[];
  /** Part de ces plateaux où l'unité porte au moins 2 objets complets (rôle de carry). */
  carry: number;
  /** Ensembles de 3 objets complets les plus fréquents (ordre alphabétique des identifiants). */
  builds: (Agg & { items: string[] })[];
};

/**
 * reroll : rester bas et relancer pour des 3 étoiles bon marché ; level : monter pour trouver le carry ;
 * hybrid : reroll d'unités bon marché, puis montée pour un carry plus cher. Règle : docs/tft/expertise-tft.md, 9.8.
 */
export type PlayStyle = 'reroll' | 'level' | 'hybrid';

export type Comp = Agg & {
  id: string;
  carry: string | null;
  trait: string | null;
  /**
   * Tier relatif : rang de la place moyenne affichée (avg) parmi les compos assez jouées (voir tiersByRank).
   * null : la compo est sur moins de thresholds.tierPick des plateaux, trop rare pour un tier.
   */
  tier: 'S' | 'A' | 'B' | 'C' | 'D' | null;
  /**
   * Concurrence dans un lobby : tiers des compos classées triées par taux de jeu (high = le tiers le plus joué).
   * Une compo sans tier est « low ».
   */
  contest: 'high' | 'medium' | 'low';
  /** Style déduit des carrys visés (voir playStyleOf). */
  style: PlayStyle;
  /** Niveau où la compo cherche son carry principal (niveau de reroll pour un reroll). */
  level: number;
  /** Hybride seulement : niveau de reroll des unités bon marché visées en 3 étoiles. */
  rerollLevel: number | null;
  /**
   * Porteurs d'objets : le carry principal, puis les unités qui portent au moins 2 objets complets dans au moins
   * 30 % des parties (des tanks y figurent : ce ne sont pas tous des carrys).
   */
  carries: string[];
  /** Niveau final moyen observé (dépend aussi de la survie). */
  avgLevel: number;
  /** Répartition des places de 1 à 8 (nombre de plateaux). */
  placements: number[];
  /**
   * Marge d'erreur à 95 % de la place moyenne (voir margin95) : la vraie moyenne de la compo est probablement
   * entre avg − margin et avg + margin. null sous 2 plateaux.
   */
  margin: number | null;
  /** Plateau type : les unités les plus fréquentes, autant que la taille moyenne des plateaux. */
  board: string[];
  units: CompUnit[];
  traits: (Agg & { id: string; units: number; style: number; freq: number })[];
  /** traitUnits : palier le plus fréquent du trait de l'emblème quand il est porté (unités ; 0 = trait inactif). */
  emblems: (Agg & { id: string; holder: string | null; traitUnits: number })[];
  /** Plateaux les plus joués de la compo (mêmes unités habituelles), 4 au plus, avec leurs stats. */
  variants: (Agg & { units: string[] })[];
};

/** Statistiques d'une combinaison d'emblèmes dans une compo (outil Emblèmes). */
export type EmblemSet = {
  emblems: string[];
  /** holders et traitUnits : par emblème, l'unité qui le porte le plus souvent et le palier atteint par son trait. */
  comps: (Agg & { comp: string; holders: Record<string, string>; traitUnits: Record<string, number> })[];
};

export type StatsFile = {
  meta: {
    generatedAt: string;
    set: number;
    queue: number;
    region: string;
    rank: string;
    games: number;
    boards: number;
    from: string;
    to: string;
    /** Parties par palier du joueur qui a servi de point de départ. */
    seeds: Record<string, number>;
    /** Seuils utilisés (plateaux minimum). */
    thresholds: {
      comp: number;
      unitItem: number;
      build: number;
      emblemSet: number;
      variant: number;
      tierPick: number;
    };
  };
  units: UnitStats[];
  items: ItemStats[];
  traits: TraitStats[];
  comps: Comp[];
  emblemSets: EmblemSet[];
};
