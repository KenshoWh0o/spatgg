/** Une partie dépliée : les huit plateaux, et ce que la partie d'un joueur dit à côté des chiffres de sa compo. */
import { baseItem, playedItems, type Comp, type Mean } from '@spatgg/stats';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import { boardHref } from '@/lib/planner-catalog';
import { itemView, unitView } from '@/lib/views';
import type { RiotId } from './address';
import { boardLine, playedComp, type BoardLine, type PlayedComp } from './profile';
import { readBoard, type Reading } from './recognise';
import type { Lobby } from './types';

export type LobbyLine = BoardLine & {
  place: number;
  name: string | null;
  tag: string | null;
  seconds: number;
  mine: boolean;
  /** Adresse qui ouvre ce plateau dans le planificateur. */
  planner: string;
};
export type Review = {
  comp: PlayedComp & { avg: number };
  /** Joueurs du lobby sur la compo, lui compris, et place moyenne qui va avec. */
  contested: { players: number; avg: number | null; alone: number | null };
  /** Son niveau, la place moyenne à ce niveau et au suivant, avec cette compo. */
  level: { mine: number; avg: number | null; next: { level: number; avg: number } | null };
  carriers: {
    unit: UnitView;
    role: 'carry' | 'tank';
    stars: number;
    starAvg: number | null;
    /** Une étoile de plus : ce que la compo fait alors. */
    upgrade: { stars: number; avg: number } | null;
    items: { item: ItemView; fits: boolean }[];
    /** Combinaison la plus jouée sur ce porteur. */
    best: ItemView[];
  }[];
  missing: { unit: UnitView; freq: number }[];
};
export type MatchView = { id: string; at: number; seconds: number; lines: LobbyLine[]; review: Review | null };

/** Une unité est au cœur d'une compo quand quatre plateaux sur cinq la jouent. */
const CORE = 0.8;

const sameId = (a: string | null, b: string) => a?.toLowerCase().replace(/\s/g, '') === b.toLowerCase().replace(/\s/g, '');

function reviewOf({ board, comp }: Reading & { comp: Comp }, players: number, locale: string): Review {
  const at = <T extends Mean>(list: T[], test: (x: T) => boolean) => list.find(test)?.avg ?? null;
  const next = comp.levels.find((l) => l.level === board.level + 1);
  return {
    comp: { ...playedComp(comp, locale)!, avg: comp.avg },
    contested: {
      players,
      avg: at(comp.contested, (c) => c.players === Math.min(players, 3)),
      alone: at(comp.contested, (c) => c.players === 1),
    },
    level: {
      mine: board.level,
      avg: at(comp.levels, (l) => l.level === board.level),
      next: next ? { level: next.level, avg: next.avg } : null,
    },
    carriers: comp.carriers.flatMap((carrier) => {
      // Deux exemplaires du porteur : on regarde le mieux équipé, puis le plus étoilé.
      const [unit] = board.units
        .filter((u) => u.id === carrier.id)
        .sort((a, b) => b.items.length - a.items.length || b.star - a.star);
      if (!unit) return [];
      const wanted = playedItems(comp, carrier.id)!;
      const upgrade = carrier.stars.find((s) => s.star === unit.star + 1);
      return [
        {
          unit: unitView(carrier.id, locale),
          role: carrier.role,
          stars: unit.star,
          starAvg: at(carrier.stars, (s) => s.star === unit.star),
          upgrade: upgrade ? { stars: upgrade.star, avg: upgrade.avg } : null,
          items: unit.items.map((id) => ({ item: itemView(id, locale), fits: wanted.has(baseItem(id)) })),
          best: (carrier.builds[0]?.items ?? []).map((id) => itemView(id, locale)),
        },
      ];
    }),
    missing: comp.units
      .filter((u) => u.freq >= CORE && !board.units.some((b) => b.id === u.id))
      .map((u) => ({ unit: unitView(u.id, locale), freq: u.freq })),
  };
}

export function matchView(lobby: Lobby, who: RiotId | null, locale: string): MatchView {
  const read = lobby.boards.map((b) => ({
    b,
    reading: readBoard(b, b.place),
    mine: Boolean(who && sameId(b.name, who.name) && sameId(b.tag, who.tag)),
  }));
  const me = read.find((r) => r.mine);
  const comp = me?.reading.comp ?? null;
  return {
    id: lobby.id,
    at: lobby.at,
    seconds: lobby.seconds,
    lines: read.map(({ b, reading, mine }) => ({
      ...boardLine(b, reading, locale),
      place: b.place,
      name: b.name,
      tag: b.tag,
      seconds: b.seconds,
      mine,
      planner: boardHref(b.units.map(([id, star, ...items]) => ({ id, star, items }))),
    })),
    review: me && comp ? reviewOf({ ...me.reading, comp }, read.filter((r) => r.reading.comp?.id === comp.id).length, locale) : null,
  };
}
