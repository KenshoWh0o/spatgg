import type { GameData } from '@spatgg/game-data';
import type { Board, RawMatch, RawParticipant } from './types';

/** Ce que le moteur doit savoir des données du set pour lire un plateau. */
export type GameIndex = {
  set: number;
  cost: Map<string, number>;
  unique: Map<string, boolean>;
  /** Genre de chaque objet : component, standard, radiant, artifact, emblem, other. */
  kind: Map<string, string>;
  /** Trait donné par chaque emblème connu. */
  emblemTrait: Map<string, string | null>;
  traitIds: Set<string>;
  /** Nombre d'unités de chaque palier d'un trait, du plus bas au plus haut. */
  traitTiers: Map<string, number[]>;
  /** Niveau de joueur exigé pour débloquer un champion (0 si aucun). */
  unlockLevel: Map<string, number>;
  /** Les deux composants d'un objet ; un objet radieux a ceux de son objet de base. */
  recipe: Map<string, [string, string]>;
};

/** Objet de base d'un objet radieux (« DA_WarmogsArmorRadiant » → « DA_WarmogsArmor »). */
export const baseItem = (item: string) => item.replace(/_?Radiant$/, '');

export function indexGame(game: GameData): GameIndex {
  const known = new Map(game.items.flatMap((i) => (i.recipe ? [[i.id, i.recipe] as const] : [])));
  return {
    set: game.meta.set,
    cost: new Map(game.champions.map((c) => [c.id, c.cost])),
    unique: new Map(game.traits.map((t) => [t.id, t.unique])),
    kind: new Map(game.items.map((i) => [i.id, i.kind])),
    emblemTrait: new Map(game.items.filter((i) => i.kind === 'emblem').map((i) => [i.id, i.trait])),
    traitIds: new Set(game.traits.map((t) => t.id)),
    traitTiers: new Map(game.traits.map((t) => [t.id, (t.tiers ?? []).map((tier) => tier.minUnits).sort((a, b) => a - b)])),
    unlockLevel: new Map((game.unlocks ?? []).map((u) => [u.champion, u.requiredPlayerLevel ?? 0])),
    recipe: new Map(
      game.items.flatMap((i) => {
        const recipe = known.get(i.id) ?? (i.kind === 'radiant' ? known.get(baseItem(i.id)) : undefined);
        return recipe ? [[i.id, recipe] as const] : [];
      }),
    ),
  };
}

/** Objets qui comptent pour désigner un carry : objets complets, radieux et artefacts. */
const COMPLETED = new Set(['standard', 'radiant', 'artifact']);

/**
 * Objets défensifs du set 19 : leurs effets dans le jeu ne donnent aucun dégât (armure, résistance magique, PV,
 * boucliers, durabilité, soins, scission autour du porteur). Classement fait d'après les textes du jeu
 * (docs/tft/expertise-tft.md, 9.8) ; les versions radieuses suivent leur objet de base.
 */
export const DEFENSIVE_ITEMS = new Set([
  'DA_BrambleVest',
  'DA_Crownguard',
  'DA_DragonsClaw',
  'DA_Evenshroud',
  'DA_GargoyleStoneplate',
  'DA_IonicSpark',
  'DA_ProtectorsVow',
  'DA_SpiritVisage',
  'DA_SteadfastHeart',
  'DA_SunfireCape',
  'DA_WarmogsArmor',
]);

/** Objets neutres : effet selon le rôle (Casque adaptatif), objets aléatoires (Gants de voleur), objets du Tacticien. */
export const NEUTRAL_ITEMS = new Set([
  'DA_AdaptiveHelm',
  'DA_ThiefsGloves',
  'DA_TacticiansCape',
  'DA_TacticiansCrown',
  'DA_TacticiansShield',
]);

/** Rôle d'un objet complet : offensif, défensif ou neutre (artefacts : neutres, non classés). null s'il n'est pas complet. */
export function itemRole(item: string, game: GameIndex): 'offense' | 'defense' | 'neutral' | null {
  const kind = game.kind.get(item) ?? '';
  if (!COMPLETED.has(kind)) return null;
  if (kind === 'artifact') return 'neutral';
  const base = baseItem(item);
  if (DEFENSIVE_ITEMS.has(base)) return 'defense';
  if (NEUTRAL_ITEMS.has(base)) return 'neutral';
  return 'offense';
}

/** Un objet inconnu des données dont le nom finit par « _Emblem » est un emblème (augment, mode). */
export function emblemTraitOf(item: string, game: GameIndex): string | null | undefined {
  if (game.emblemTrait.has(item)) return game.emblemTrait.get(item) ?? null;
  const m = /^(.+)_Emblem$/.exec(item);
  if (m && !game.kind.has(item)) return game.traitIds.has(m[1]) ? m[1] : null;
  return undefined;
}

export function toBoard(p: RawParticipant, game: GameIndex): Board {
  const emblems: Board['emblems'] = [];
  const units = p.units
    .filter((u) => game.cost.has(u.character_id))
    .map((u) => {
      let completed = 0;
      let offensive = 0;
      for (const item of u.itemNames) {
        const trait = emblemTraitOf(item, game);
        if (trait !== undefined) {
          emblems.push({ item, trait, holder: u.character_id });
          continue;
        }
        const role = itemRole(item, game);
        if (role) completed++;
        if (role === 'offense') offensive++;
      }
      return { id: u.character_id, cost: game.cost.get(u.character_id)!, star: u.tier, items: u.itemNames, completed, offensive };
    });
  const traits = p.traits
    .filter((t) => t.style > 0)
    .map((t) => ({ id: t.name, units: t.num_units, style: t.style, unique: game.unique.get(t.name) ?? false }));
  return { placement: p.placement, level: p.level, lastRound: p.last_round, units, traits, emblems };
}

/** Parties gardées : classé solo (file 1100) du set des données. */
export function keepMatch(m: RawMatch, set: number): boolean {
  return m.info.queue_id === 1100 && m.info.tft_set_number === set && m.info.participants.length === 8;
}
