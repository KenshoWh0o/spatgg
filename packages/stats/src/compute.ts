/** Calcul de toutes les stats à partir des parties collectées. Fonction pure : pas de fichier, pas de réseau. */
import type { GameData } from '@spatgg/game-data';
import { AccMap, Acc, round, Tally } from './aggregate';
import { assignBoard, findArchetypes, type Archetype, type ArchetypeParams } from './archetypes';
import { indexGame, keepMatch, toBoard, type GameIndex } from './board';
import { compReport, levelGap, slugsFor, type Minima } from './comp-report';
import { elementStats } from './elements';
import type { ArchetypeFile, Board, Comp, EmblemSet, RawMatch, SampleMeta, StatsFile } from './types';

export type MatchInput = { match: RawMatch; seed?: string };

/** Une compo a sa fiche à partir de ce nombre de plateaux. */
export const MIN_BOARDS = 100;
/** Plateaux minimum pour un couple (objet et porteur, champion et compo…). */
export const MIN_ELEMENT = 20;
/** Une combinaison d'emblèmes est déjà rare : on montre son nombre de parties plutôt que de la cacher. */
export const MIN_EMBLEM_SET = 5;

export type ComputeOptions = {
  region: string;
  rank: string;
  now?: Date;
  previous?: { patch: string; inputs: MatchInput[] };
  minBoards?: number;
  minElement?: number;
  minEmblemSet?: number;
  minima?: Partial<Minima>;
  archetypes?: Partial<ArchetypeParams>;
};

/** Sous-ensembles non vides d'une liste triée, jusqu'à `max` éléments. */
export function subsets<T>(list: T[], max: number): T[][] {
  const out: T[][] = [];
  const walk = (start: number, current: T[]) => {
    for (let i = start; i < list.length; i++) {
      const next = [...current, list[i]];
      out.push(next);
      if (next.length < max) walk(i + 1, next);
    }
  };
  walk(0, []);
  return out;
}

/** Parties du set en classé solo, dans un ordre fixe : le calcul doit rendre la même chose à chaque fois. */
function readSample(inputs: MatchInput[], patch: string, gi: GameIndex) {
  const kept = inputs
    .filter((i) => keepMatch(i.match, gi.set))
    .sort((a, b) => (a.match.metadata.match_id < b.match.metadata.match_id ? -1 : 1));
  const lobbies = kept.map((i) => i.match.info.participants.map((p) => toBoard(p, gi)));
  const dates = kept.map((i) => i.match.info.game_datetime).sort((a, b) => a - b);
  const iso = (at: number | undefined) => (at === undefined ? '' : new Date(at).toISOString());
  const boards = lobbies.flat();
  const meta: SampleMeta = { patch, games: kept.length, boards: boards.length, from: iso(dates[0]), to: iso(dates.at(-1)) };
  return { kept, lobbies, boards, meta };
}

/** Combinaisons d'emblèmes (1 à 4) vues sur un même plateau, et les compos où elles ont été jouées. */
function emblemSetsOf(boards: Board[], comps: (string | null)[], gi: GameIndex, min: number): EmblemSet[] {
  const reached = (b: Board, trait: string) => {
    const units = b.traits.find((t) => t.id === trait)?.units ?? 0;
    return gi.traitTiers.get(trait)?.filter((min) => min <= units).at(-1) ?? 0;
  };
  type Seen = { acc: Acc; boards: Set<Board>; holders: Map<string, Tally<string>>; tiers: Map<string, Tally<number>> };
  const sets = new Map<string, Map<string, Seen>>();
  const members = new Map<string, Board[]>();
  boards.forEach((b, i) => {
    const id = comps[i];
    if (!id) return;
    if (!members.has(id)) members.set(id, []);
    members.get(id)!.push(b);
  });
  boards.forEach((b, i) => {
    const comp = comps[i];
    if (!comp || !b.emblems.length) return;
    const emblems = b.emblems.map((e) => e.item).sort();
    for (const [key, set] of new Map(subsets(emblems, 4).map((set) => [set.join('+'), set]))) {
      const byComp = sets.get(key) ?? new Map<string, Seen>();
      const entry = byComp.get(comp) ?? {
        acc: new Acc(),
        boards: new Set(),
        holders: new Map(set.map((item) => [item, new Tally<string>()])),
        tiers: new Map(set.map((item) => [item, new Tally<number>()])),
      };
      entry.acc.add(b.placement);
      entry.boards.add(b);
      for (const e of b.emblems) {
        entry.holders.get(e.item)?.add(e.holder);
        if (e.trait) entry.tiers.get(e.item)?.add(reached(b, e.trait));
      }
      byComp.set(comp, entry);
      sets.set(key, byComp);
    }
  });
  /** Même emblème deux fois : deux porteurs différents, du plus fréquent au moins fréquent. */
  const holdersOf = (set: string[], holders: Map<string, Tally<string>>) =>
    set.map((item, i) => {
      const ranked = holders.get(item)!.sorted();
      return (ranked[i - set.indexOf(item)] ?? ranked[0])[0];
    });
  const effect = (comp: string, seen: Set<Board>) => {
    const gap = levelGap([...seen], members.get(comp)!.filter((b) => !seen.has(b)));
    return gap && round(gap.delta, 3);
  };
  return [...sets]
    .map(([key, byComp]) => {
      const set = key.split('+');
      return {
        emblems: set,
        comps: [...byComp]
          .filter(([, e]) => e.acc.n >= min)
          .map(([id, e]) => ({
            id,
            ...e.acc.mean(),
            delta: effect(id, e.boards),
            holders: holdersOf(set, e.holders),
            tiers: set.map((item) => e.tiers.get(item)!.top() ?? 0),
          }))
          .sort((a, b) => a.avg - b.avg || b.n - a.n || (a.id < b.id ? -1 : 1)),
      };
    })
    .filter((s) => s.comps.length)
    .sort((a, b) => a.emblems.length - b.emblems.length || (a.emblems.join() < b.emblems.join() ? -1 : 1));
}

/** Unités qui distinguent une compo des autres du même nom, de la plus parlante à la moins parlante. */
function distinctive(center: Archetype, same: Archetype[]): string[] {
  const gap = (id: string) => center[id] - Math.max(0, ...same.map((c) => c[id] ?? 0));
  return Object.keys(center).sort((a, b) => gap(b) - gap(a) || (a < b ? -1 : 1));
}

export function computeStats(inputs: MatchInput[], game: GameData, options: ComputeOptions): { stats: StatsFile; archetypes: ArchetypeFile } {
  const gi = indexGame(game);
  const now = readSample(inputs, game.meta.patch, gi);
  const past = options.previous ? readSample(options.previous.inputs, options.previous.patch, gi) : null;
  const centers = findArchetypes(now.boards, options.archetypes);
  const assigned = now.boards.map((b) => assignBoard(b, centers));
  const pastAssigned = past?.boards.map((b) => assignBoard(b, centers)) ?? [];

  // Joueurs sur la même compo dans chaque partie.
  const crowd = new Map<string, number>();
  assigned.forEach((k, i) => {
    const key = `${Math.floor(i / 8)}|${k}`;
    crowd.set(key, (crowd.get(key) ?? 0) + 1);
  });
  const members = centers.map((_, k) => assigned.flatMap((a, i) => (a === k ? [i] : [])));
  const shown = [...centers.keys()].filter((k) => members[k].length >= (options.minBoards ?? MIN_BOARDS));
  shown.sort((a, b) => members[b].length - members[a].length || a - b);
  const hidden = members.filter((list, k) => list.length > 0 && !shown.includes(k));

  const reports = shown.map((k) =>
    compReport(
      {
        boards: members[k].map((i) => now.boards[i]),
        players: members[k].map((i) => crowd.get(`${Math.floor(i / 8)}|${k}`)!),
        totalBoards: now.boards.length,
        lobbies: now.lobbies.length,
        previous: past && { boards: past.boards.filter((_, i) => pastAssigned[i] === k), totalBoards: past.boards.length },
      },
      gi,
      options.minima,
    ),
  );
  const slugs = slugsFor(
    reports.map((r, i) => ({
      carry: r.carry,
      trait: r.trait,
      others: distinctive(
        centers[shown[i]],
        reports.flatMap((o, j) => (j !== i && o.carry === r.carry && o.trait === r.trait ? [centers[shown[j]]] : [])),
      ),
    })),
    {
      units: new Map(game.champions.map((c) => [c.id, c.name.en])),
      traits: new Map(game.traits.map((t) => [t.id, t.name.en])),
    },
  );
  const comps: Comp[] = reports
    .map((r, i) => ({ id: slugs[i].slug, partner: slugs[i].partner, ...r }))
    .sort((a, b) => a.prudent - b.prudent || b.n - a.n);
  const idOf = new Map(shown.map((k, i) => [k, slugs[i].slug]));
  const compOf = assigned.map((k) => (k === null ? null : (idOf.get(k) ?? null)));

  const seeds: Record<string, number> = {};
  for (const i of now.kept) seeds[i.seed ?? 'unknown'] = (seeds[i.seed ?? 'unknown'] ?? 0) + 1;
  const levels = new AccMap<number>();
  for (const b of now.boards) levels.add(b.level, b.placement);

  const stats: StatsFile = {
    meta: {
      ...now.meta,
      generatedAt: (options.now ?? new Date()).toISOString(),
      set: gi.set,
      queue: 1100,
      region: options.region,
      rank: options.rank,
      seeds,
      previous: past?.meta ?? null,
      rare: { comps: hidden.length, boards: hidden.reduce((sum, list) => sum + list.length, 0) },
      unclassified: assigned.filter((k) => k === null).length,
    },
    levels: levels
      .entries()
      .map(([level, acc]) => ({ level, ...acc.mean() }))
      .sort((a, b) => a.level - b.level),
    ...elementStats({ boards: now.boards, comps: compOf }, past?.boards ?? [], gi, options.minElement ?? MIN_ELEMENT),
    comps,
    emblemSets: emblemSetsOf(now.boards, compOf, gi, options.minEmblemSet ?? MIN_EMBLEM_SET),
  };
  const trimmed = (center: Archetype) =>
    Object.fromEntries(Object.entries(center).flatMap(([id, w]) => (w >= 0.005 ? [[id, Number(w.toFixed(3))]] : [])));
  const archetypes: ArchetypeFile = {
    patch: game.meta.patch,
    comps: centers.map((center, k) => ({ id: idOf.get(k) ?? null, center: trimmed(center) })),
  };
  return { stats, archetypes };
}
