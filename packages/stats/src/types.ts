/** Types du moteur de stats : parties d'entrée (API Riot, champs utiles) et fichier de stats produit. */

/** Ce que le moteur lit d’une partie TFT (match-v1). Aucun identifiant de joueur n’entre dans les stats. */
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

/** Résultat d'un ensemble de plateaux. */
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
/** Avec le détail des places : nombre de plateaux à la 1re, 2e … 8e place (l'égaliseur du site). */
export type Spread = Agg & { places: number[] };
/** Mesure courte : combien de plateaux, à quelle place moyenne. */
export type Mean = { n: number; avg: number };
/** Même élément sur le patch précédent. */
export type Previous = Mean & { pick: number };

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';

/**
 * reroll : rester bas et relancer pour des 3 étoiles bon marché ; level : monter pour trouver le carry ;
 * hybrid : reroll d'unités bon marché, puis montée pour un carry plus cher. Règle : docs/tft/expertise-tft.md, 9.8.
 */
export type PlayStyle = 'reroll' | 'level' | 'hybrid';

export type Star = 1 | 2 | 3;
export type PlacedUnit = { id: string; star: Star };

/** Combinaison de trois objets terminés sur un porteur. `rate` : part de ses plateaux à trois objets. */
export type Build = Mean & { items: string[]; rate: number };
/** Objet d'un porteur qui a ses trois objets. `delta` : écart à la place moyenne de ce porteur ainsi équipé. */
export type HeldItem = Mean & { id: string; rate: number; delta: number };

export type CompUnit = {
  id: string;
  /** Part des plateaux de la compo qui ont cette unité (0 à 1). */
  freq: number;
  /** Quand l'unité est là : part des plateaux où elle finit à 1, 2, 3 étoiles. */
  stars: [number, number, number];
  /** Quand l'unité est là : objets terminés portés en moyenne. */
  items: number;
};

/** Unité qui porte les objets de la compo. */
export type Carrier = {
  id: string;
  /** carry : surtout des objets offensifs ; tank : surtout des objets défensifs. */
  role: 'carry' | 'tank';
  /** Ce que devient la compo selon les étoiles obtenues sur ce porteur. */
  stars: (Mean & { star: Star })[];
  /** Plateaux où il a ses trois objets terminés. */
  full: Mean;
  builds: Build[];
  items: HeldItem[];
};

/** Plateau vraiment joué, le plus représentatif des parties finies à ce niveau. */
export type LevelBoard = Mean & { level: number; units: PlacedUnit[] };

/**
 * Ce qui change le résultat de la compo : emblème, artefact ou unité en plus. `delta` : écart de place avec les
 * plateaux de la compo qui ne l'ont pas, à niveau de joueur égal (négatif = mieux) ; `margin` : marge à 95 %.
 */
export type Lever = {
  kind: 'emblem' | 'artifact' | 'unit';
  id: string;
  /** Unité qui porte le plus souvent l'emblème ou l'artefact. */
  holder: string | null;
  n: number;
  /** Part des plateaux de la compo. */
  rate: number;
  delta: number;
  margin: number;
};

export type Comp = Spread & {
  /** Adresse stable : « jax-bodyguard ». */
  id: string;
  carry: string;
  /** Deuxième unité du nom, seulement quand « carry + trait » désigne plusieurs compos. */
  partner: string | null;
  trait: string | null;
  /** Place moyenne ramenée vers 4,5 quand il y a peu de parties (prudentAverage) : elle sert à classer. */
  prudent: number;
  /** Marge d'erreur à 95 % de la place moyenne. */
  margin: number;
  tier: Tier;
  /** Joueurs sur cette compo dans une partie, en moyenne. */
  perGame: number;
  /** Style déduit des carrys visés (playStyleOf). */
  style: PlayStyle;
  /** Niveau où la compo cherche son carry principal (niveau de reroll pour un reroll). */
  level: number;
  /** Hybride : niveau où relancer pour les unités bon marché. */
  rerollLevel: number | null;
  /** Niveau final moyen, et résultat par niveau final. */
  avgLevel: number;
  levels: (Mean & { level: number })[];
  /** Résultat selon le nombre de joueurs sur la compo dans la partie (3 = trois ou plus). */
  contested: (Mean & { players: Star })[];
  units: CompUnit[];
  carriers: Carrier[];
  traits: (Mean & { id: string; units: number; style: number; freq: number })[];
  boards: LevelBoard[];
  /** Composants dépensés par plateau, du plus demandé au moins demandé. */
  components: { id: string; perBoard: number }[];
  /** Objets de la compo (tous porteurs) : part des plateaux et porteur habituel. */
  items: { id: string; freq: number; holder: string }[];
  levers: Lever[];
  previous: Previous | null;
};

/** Compo où un élément est joué : `freq` = part des plateaux de cette compo. */
export type InComp = Mean & { id: string; freq: number };

export type UnitStats = Spread & {
  id: string;
  cost: number;
  byStar: (Mean & { star: Star })[];
  full: Mean;
  items: HeldItem[];
  builds: Build[];
  comps: InComp[];
  previous: Previous | null;
};
export type ItemStats = Spread & {
  id: string;
  /**
   * Effet propre : écart de place avec les plateaux où le même porteur a autant d'objets (négatif = mieux).
   * null quand il y a trop peu de points de comparaison.
   */
  delta: number | null;
  holders: (Mean & { id: string; delta: number })[];
  comps: InComp[];
  previous: Previous | null;
};
export type TraitStats = {
  id: string;
  tiers: (Spread & { units: number; style: number })[];
  comps: InComp[];
  previous: Previous | null;
};

/** Combinaison d'emblèmes vue sur un même plateau : ce qu'elle donne dans chaque compo. */
export type EmblemSet = {
  /** Triés ; un emblème qu'on a en double y est deux fois. */
  emblems: string[];
  /**
   * delta : écart de place avec les plateaux de la compo qui n'ont pas cette combinaison, à niveau de joueur égal
   * (null si aucun niveau n'est commun). Dans l'ordre des emblèmes, holders : l'unité qui le porte le plus souvent ;
   * tiers : le palier que son trait atteint le plus souvent (nombre d'unités du palier, 0 s'il reste inactif).
   */
  comps: (Mean & { id: string; delta: number | null; holders: string[]; tiers: number[] })[];
};

export type SampleMeta = {
  patch: string;
  games: number;
  boards: number;
  from: string;
  to: string;
};

export type StatsFile = {
  meta: SampleMeta & {
    generatedAt: string;
    set: number;
    queue: number;
    region: string;
    rank: string;
    /** Parties par palier du joueur qui a servi de point de départ. */
    seeds: Record<string, number>;
    /** Échantillon du patch précédent, s'il y en a un. */
    previous: SampleMeta | null;
    /** Plateaux des compos trop rares pour être jugées, et plateaux qui ne ressemblent à aucune compo. */
    rare: { comps: number; boards: number };
    unclassified: number;
  };
  /** Place moyenne selon le niveau final, toutes compos confondues. */
  levels: (Mean & { level: number })[];
  units: UnitStats[];
  items: ItemStats[];
  traits: TraitStats[];
  comps: Comp[];
  emblemSets: EmblemSet[];
};

/** Centres des compos : servent à reconnaître la compo d'une partie de joueur. id null : compo trop rare. */
export type ArchetypeFile = { patch: string; comps: { id: string | null; center: Record<string, number> }[] };
