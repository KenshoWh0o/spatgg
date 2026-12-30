/** Plateau final d'un joueur → plateau lu par le moteur de stats, et la compo qu'il jouait. */
import { assignBoard, indexGame, toBoard, type ArchetypeFile, type Board, type Comp } from '@spatgg/stats';
import file from '@spatgg/stats/archetypes.json';
import { compById } from '@/lib/comps';
import { game } from '@/lib/game';
import type { FinalBoard } from './types';

const archetypes = file as unknown as ArchetypeFile;
const centers = archetypes.comps.map((c) => c.center);
const index = indexGame(game);

export type Reading = { board: Board; comp: Comp | null };

export function readBoard(board: FinalBoard, place: number): Reading {
  const read = toBoard(
    {
      placement: place,
      level: board.level,
      last_round: board.round,
      units: board.units.map(([id, star, ...items]) => ({ character_id: id, tier: star, itemNames: items })),
      traits: board.traits.map(([name, units, style]) => ({ name, num_units: units, style, tier_current: style })),
    },
    index,
  );
  const k = assignBoard(read, centers);
  const id = k === null ? null : archetypes.comps[k].id;
  return { board: read, comp: (id && compById.get(id)) || null };
}
