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
};

export function indexGame(game: GameData): GameIndex {
  return {
    set: game.meta.set,
    cost: new Map(game.champions.map((c) => [c.id, c.cost])),
    unique: new Map(game.traits.map((t) => [t.id, t.unique])),
    kind: new Map(game.items.map((i) => [i.id, i.kind])),
    emblemTrait: new Map(game.items.filter((i) => i.kind === 'emblem').map((i) => [i.id, i.trait])),
    traitIds: new Set(game.traits.map((t) => t.id)),
  };
}

/** Objets qui comptent pour désigner un carry : objets complets, radieux et artefacts. */
const COMPLETED = new Set(['standard', 'radiant', 'artifact']);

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
      for (const item of u.itemNames) {
        const trait = emblemTraitOf(item, game);
        if (trait !== undefined) emblems.push({ item, trait, holder: u.character_id });
        else if (COMPLETED.has(game.kind.get(item) ?? '')) completed++;
      }
      return { id: u.character_id, cost: game.cost.get(u.character_id)!, star: u.tier, items: u.itemNames, completed };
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
