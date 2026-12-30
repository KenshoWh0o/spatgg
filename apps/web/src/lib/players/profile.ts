/** Fiche d'un joueur : tout ce que la page montre, calculé à partir de ses dernières parties. */
import { AXES, measure, placeIn, playedGame, type Axis, type FootprintFile, type Tier } from '@spatgg/stats';
import file from '@spatgg/stats/footprint.json';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { TraitView } from '@/components/stage/TraitMark';
import { compNames, stats, styleKey } from '@/lib/comps';
import { championById, game } from '@/lib/game';
import { gradeOf, type Grade } from '@/lib/perf';
import { itemView, traitView, unitView } from '@/lib/views';
import { badgesOf, type Badge } from './badges';
import { readBoard, type Reading } from './recognise';
import { recordsOf, type Records } from './records';
import { roundLabel } from './series';
import type { FinalBoard, PlayerProfile, RankEntry } from './types';

export const reference = file as unknown as FootprintFile;

export type PlayedComp = { id: string; lead: string; trait: string | null; tier: Tier; carry: UnitView };
export type BoardLine = {
  level: number;
  /** Manche de fin : « 6-1 ». */
  round: string;
  gold: number;
  comp: PlayedComp | null;
  units: { unit: UnitView; stars: number; items: ItemView[] }[];
  traits: { trait: TraitView; count: number; style: number }[];
};
export type GameLine = BoardLine & { id: string; at: number; seconds: number; place: number };
/** Résultat du joueur avec un champion, un objet, un trait ou une compo. */
export type Result = { n: number; avg: number; top4: number; win: number };
export type AxisView = {
  axis: Axis;
  value: number | null;
  n: number;
  /** Part des joueurs de référence qui font moins ; null sous le minimum de parties. */
  share: number | null;
  grade: Grade | null;
};
export type ProfileView = {
  name: string;
  tag: string;
  refreshedAt: number | null;
  /** Parties connues du joueur ; `games` n'en contient que les plus récentes. */
  total: number;
  ranks: RankEntry[];
  games: GameLine[];
  summary: { n: number; avg: number | null; top4: number; win: number; places: number[] };
  comps: (PlayedComp & Result & { meta: number })[];
  /** `meta` : place moyenne de tout le monde avec le même élément, si notre échantillon la connaît. */
  units: (Result & { unit: UnitView; meta: number | null })[];
  items: (Result & { item: ItemView; meta: number | null })[];
  traits: (Result & { trait: TraitView; meta: number | null })[];
  footprint: AxisView[];
  /** Ce que les axes résument, en clair, sur les mêmes parties. */
  facts: { n: number; level: number; highCost: number; threeStars: number; comps: number };
  badges: Badge[];
  records: Records;
  /** Porteurs des compos les plus jouées, trois au plus : ils illustrent l'en-tête. */
  faces: string[];
};

/** Place moyenne de tout le monde avec un champion, un objet ou un trait (tous paliers réunis). */
const everyone = new Map<string, number>([
  ...stats.units.map((u) => [u.id, u.avg] as const),
  ...stats.items.map((i) => [i.id, i.avg] as const),
  ...stats.traits.map(({ id, tiers }) => {
    const n = tiers.reduce((sum, t) => sum + t.n, 0);
    return [id, tiers.reduce((sum, t) => sum + t.avg * t.n, 0) / n] as const;
  }),
]);
const meta = (id: string) => everyone.get(id) ?? null;

export function playedComp(comp: Reading['comp'], locale: string): PlayedComp | null {
  if (!comp) return null;
  const { lead, trait } = compNames(comp, locale);
  return { id: comp.id, lead, trait, tier: comp.tier, carry: unitView(comp.carry, locale) };
}

/** Le plateau tel qu'on l'affiche : unités du moins cher au plus cher, comme sur les fiches de compo. */
export function boardLine(final: FinalBoard, reading: Reading, locale: string): BoardLine {
  const cost = (id: string) => championById.get(id)?.cost ?? 0;
  return {
    level: final.level,
    round: roundLabel(final.round),
    gold: final.gold,
    comp: playedComp(reading.comp, locale),
    units: final.units
      .filter(([id]) => championById.has(id))
      .sort((a, b) => cost(a[0]) - cost(b[0]))
      .map(([id, stars, ...items]) => ({ unit: unitView(id, locale), stars, items: items.map((item) => itemView(item, locale)) })),
    traits: [...final.traits]
      .sort((a, b) => b[2] - a[2] || b[1] - a[1])
      .map(([id, count, style]) => ({ trait: traitView(id, locale), count, style })),
  };
}

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

const result = (places: number[]): Result => ({
  n: places.length,
  avg: places.reduce((a, b) => a + b, 0) / places.length,
  top4: places.filter((p) => p <= 4).length / places.length,
  win: places.filter((p) => p === 1).length / places.length,
});

/** Résultats par élément, chaque partie comptée une fois par élément ; du plus joué au moins joué. */
function results(games: { place: number; ids: Iterable<string> }[]): (Result & { id: string })[] {
  const places = new Map<string, number[]>();
  for (const g of games) for (const id of new Set(g.ids)) places.set(id, [...(places.get(id) ?? []), g.place]);
  return [...places].map(([id, list]) => ({ id, ...result(list) })).sort((a, b) => b.n - a.n || a.avg - b.avg);
}

export function profileView(profile: PlayerProfile, locale: string): ProfileView {
  const rows = profile.matches
    .filter((m) => m.set === game.meta.set)
    .map((m) => ({ m, reading: readBoard(m.board, m.place) }));
  const games: GameLine[] = rows.map(({ m, reading }) => ({
    id: m.id,
    at: m.at,
    seconds: m.board.seconds || m.seconds,
    place: m.place,
    ...boardLine(m.board, reading, locale),
  }));
  const places = games.map((g) => g.place);
  const played = rows.map(({ reading }) => playedGame(reading.board, reading.comp));
  const recent = played.slice(0, reference.maxGames);
  const measures = measure(recent);
  const graded = recent.length >= reference.minGames;
  const compOf = new Map(rows.flatMap(({ reading: { comp } }) => (comp ? [[comp.id, comp] as const] : [])));
  const by = (ids: (r: (typeof rows)[number]) => string[]) => results(rows.map((r) => ({ place: r.m.place, ids: ids(r) })));
  const comps = by(({ reading }) => (reading.comp ? [reading.comp.id] : []));
  const equipped = new Set(['standard', 'radiant', 'artifact', 'emblem']);
  const kind = new Map(game.items.map((i) => [i.id, i.kind]));

  return {
    name: profile.player.name,
    tag: profile.player.tag,
    refreshedAt: profile.player.refreshedAt,
    total: profile.total,
    ranks: profile.ranks,
    games,
    summary: {
      ...(places.length ? result(places) : { n: 0, avg: null, top4: 0, win: 0 }),
      places: Array.from({ length: 8 }, (_, i) => places.filter((p) => p === i + 1).length),
    },
    comps: comps.map(({ id, ...r }) => ({ ...playedComp(compOf.get(id)!, locale)!, ...r, meta: compOf.get(id)!.avg })),
    units: by(({ m }) => m.board.units.map(([id]) => id).filter((id) => championById.has(id))).map(({ id, ...r }) => ({ unit: unitView(id, locale), meta: meta(id), ...r })),
    items: by(({ m }) => m.board.units.flatMap(([, , ...items]) => items).filter((id) => equipped.has(kind.get(id) ?? ''))).map(({ id, ...r }) => ({
      item: itemView(id, locale),
      meta: meta(id),
      ...r,
    })),
    traits: by(({ m }) => m.board.traits.map(([id]) => id)).map(({ id, ...r }) => ({ trait: traitView(id, locale), meta: meta(id), ...r })),
    footprint: AXES.map((axis) => {
      const m = measures[axis];
      const share = graded && m ? placeIn(reference.axes[axis], m) : null;
      return { axis, value: m?.value ?? null, n: m?.n ?? 0, share, grade: share === null ? null : gradeOf(share) };
    }),
    facts: {
      n: recent.length,
      level: mean(recent.map((g) => g.level)),
      highCost: mean(recent.map((g) => g.highCost)),
      threeStars: mean(recent.map((g) => g.threeStars)),
      comps: new Set(recent.flatMap((g) => (g.comp ? [g.comp] : []))).size,
    },
    records: recordsOf(games),
    badges: badgesOf(
      rows.map(({ m, reading: { comp } }) => ({
        place: m.place,
        level: m.board.level,
        style: comp ? (styleKey(comp).startsWith('reroll') ? 'reroll' : comp.style) : null,
        carry: comp?.carry ?? null,
        comp: comp?.id ?? null,
      })),
    ),
    faces: [...new Set(comps.map(({ id }) => compOf.get(id)!.carry))].slice(0, 3),
  };
}
