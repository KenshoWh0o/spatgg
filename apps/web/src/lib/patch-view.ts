/**
 * La page d'un patch : chaque changement avec ses valeurs, sa raison, les compos touchées et ce que nos parties
 * mesurent avant et après. Un écart mesuré réunit tout ce que le patch a changé, et ce que les joueurs ont décidé
 * d'essayer : il ne prouve pas l'effet d'un seul changement.
 */
import type { PatchChange, PatchDiff, PatchSystem } from '@spatgg/game-data';
import type { Comp, Mean, Previous, Tier } from '@spatgg/stats';
import type { UnitView } from '@/components/stage/Portrait';
import type { TraitView } from '@/components/stage/TraitMark';
import { changeById, changesOf, changeView, patches, touches, type ChangeView } from './changes';
import { compNames, comps, stats } from './comps';
import { augmentById, championById, game, itemById, otherNames, tr, traitById } from './game';
import { encounterHref } from './openings';
import { patchDay } from './patch';
import { wayOf, type Way } from './patch-filter';
import { searchKeys } from './search';
import { itemHref, slugify, traitHref, unitHref } from './slugs';
import { trendOf } from './trend';
import { traitView, unitView } from './views';

/* ---------- Les patchs connus ---------- */

const known = [patches.current, ...(patches.next ? [patches.next] : []), ...(patches.past ?? [])];

/** Patchs qui ont une page : celui en cours, celui à venir, puis les anciens. */
export const patchVersions = () => known.map((diff) => diff.to);

export function patchOf(version: string): { diff: PatchDiff; upcoming: boolean } | null {
  const diff = known.find((d) => d.to === version);
  return diff ? { diff, upcoming: diff === patches.next } : null;
}

/** Nos parties encadrent-elles ce patch ? Sinon on ne peut rien mesurer de son effet. */
export const isCovered = (diff: PatchDiff) => stats.meta.patch === diff.to && stats.meta.previous?.patch === diff.from;

/* ---------- Avant et après, dans nos parties ---------- */

export type Shift = {
  /** Part des plateaux, avant puis après. */
  pick: [number, number];
  avg: [number, number];
  /** Sens de l'écart de place, s'il dépasse la marge d'erreur. */
  place: 'up' | 'down' | 'steady';
  /** Vrai si l'écart de popularité dépasse nettement le hasard. */
  sure: boolean;
};

/**
 * Seuil de popularité, en erreurs-types. Mesuré sur nos parties : à l'intérieur d'un même patch, la popularité d'une
 * compo ne bouge jamais de plus de 3,5 ; d'un patch à l'autre, de 10 en moyenne.
 */
const REAL = 4;
const boards = { before: stats.meta.previous?.boards ?? 0, after: stats.meta.boards };

function shiftOf(now: Mean & { pick: number }, previous: Previous | null): Shift | null {
  if (!previous || !boards.before) return null;
  const error = Math.sqrt((previous.pick * (1 - previous.pick)) / boards.before + (now.pick * (1 - now.pick)) / boards.after);
  return {
    pick: [previous.pick, now.pick],
    avg: [previous.avg, now.avg],
    place: trendOf({ n: now.n, avg: now.avg, previous })?.way ?? 'steady',
    sure: Math.abs(now.pick - previous.pick) > REAL * error,
  };
}

const units = new Map(stats.units.map((u) => [u.id, u]));
const items = new Map(stats.items.map((i) => [i.id, i]));
/** Un trait compte dès qu'un de ses paliers est actif. */
const traits = new Map(
  stats.traits.map((t) => {
    const n = t.tiers.reduce((sum, tier) => sum + tier.n, 0);
    const avg = t.tiers.reduce((sum, tier) => sum + tier.n * tier.avg, 0) / n;
    return [t.id, { ...t, n, avg, pick: t.tiers.reduce((sum, tier) => sum + tier.pick, 0) }];
  }),
);
const measured = (change: PatchChange) => ({ champion: units, trait: traits, item: items, augment: undefined })[change.kind]?.get(change.id);

export type TouchedComp = { id: string; names: ReturnType<typeof compNames>; tier: Tier; carry: UnitView; trait: TraitView | null };
const compOf = (comp: Comp, locale: string): TouchedComp => ({
  id: comp.id,
  names: compNames(comp, locale),
  tier: comp.tier,
  carry: unitView(comp.carry, locale),
  trait: comp.trait ? traitView(comp.trait, locale) : null,
});

const byPlay = [...comps].sort((a, b) => b.n - a.n);

export type CompShift = Shift &
  TouchedComp & {
    /** Combien de ses éléments le patch a renforcés et affaiblis. */
    touches: { up: number; down: number };
  };
export type UnitShift = Shift & {
  unit: UnitView;
  /** Ce que le patch lui a fait ; null s'il n'y touche pas : c'est la méta qui l'a porté ou lâché. */
  touched: 'up' | 'down' | 'other' | null;
};

/** Ce qui monte et ce qui descend, du plus grand écart au plus petit ; les écarts que le hasard peut faire n'y sont pas. */
function ranked<T extends Shift>(shifts: T[]): { up: T[]; down: T[] } {
  const gain = (s: T) => s.pick[1] - s.pick[0];
  const real = shifts.filter((s) => s.sure).sort((a, b) => gain(b) - gain(a));
  return { up: real.filter((s) => gain(s) > 0), down: real.filter((s) => gain(s) < 0).reverse() };
}

export const compShifts = (locale: string) =>
  ranked(
    comps.flatMap((comp): CompShift[] => {
      const shift = shiftOf(comp, comp.previous);
      if (!shift) return [];
      const changed = changesOf(comp).filter((c) => !c.onlyThreeStars);
      const count = (way: 'up' | 'down') => changed.filter((c) => c.direction === way).length;
      return [{ ...shift, ...compOf(comp, locale), touches: { up: count('up'), down: count('down') } }];
    }),
  );

export const unitShifts = (locale: string) =>
  ranked(
    stats.units.flatMap((unit): UnitShift[] => {
      const shift = championById.has(unit.id) ? shiftOf(unit, unit.previous) : null;
      const change = changeById.get(unit.id);
      return shift ? [{ ...shift, unit: unitView(unit.id, locale), touched: change ? wayOf(change.direction) : null }] : [];
    }),
  );

/**
 * Les visages du patch, trois au plus : les porteurs des compos qui montent le plus ; pour un patch qu'on ne peut pas
 * encore mesurer, les champions qu'il change, puis ceux des traits qu'il change, du plus cher au moins cher.
 */
export function patchFaces(diff: PatchDiff): string[] {
  const rising = isCovered(diff) ? compShifts('fr').up.map((comp) => comp.carry.id) : [];
  const of = (kind: PatchChange['kind']) => diff.changes.filter((c) => c.kind === kind).map((c) => c.id);
  const byCost = [...game.champions].sort((a, b) => b.cost - a.cost);
  const changed = of('champion');
  const traitIds = of('trait');
  const members = byCost.filter((c) => c.traits.some((id) => traitIds.includes(id))).map((c) => c.id);
  return [...new Set([...rising, ...byCost.filter((c) => changed.includes(c.id)).map((c) => c.id), ...members])].slice(0, 3);
}

/* ---------- La page ---------- */

/** Porteurs montrés pour un objet. */
const SHOWN = 4;

export type PatchRow = Omit<ChangeView, 'on'> & {
  id: string;
  /** « system » : une règle du jeu ou une rencontre. */
  kind: PatchChange['kind'] | 'system';
  /** Sa page, s'il en a une. */
  href: string | null;
  /** Portrait bordé de son coût, pour un champion. */
  unit: UnitView | null;
  way: Way;
  /** Jour du changement, en toutes lettres, s'il est arrivé après la sortie du patch. */
  on: string | null;
  /** Vrai si le changement est arrivé après nos dernières parties : son effet n'est pas encore mesuré. */
  pending: boolean;
  pick: number | null;
  shift: Shift | null;
  /** Compos qui en dépendent, la plus jouée d'abord. */
  comps: TouchedComp[];
  /** Champions qui portent le plus l'objet. */
  holders: UnitView[];
  tier: 'silver' | 'gold' | 'prismatic' | null;
  keys: string;
};

export type WallTile = { id: string; ref: string; anchor: string; name: string; icon: string; unit: UnitView | null };
export type WallColumn = { key: string; up: WallTile[]; down: WallTile[] };

export type PatchView = {
  rows: PatchRow[];
  counts: Record<Way, number>;
  /** Le mur de l'image à partager : renforcés au-dessus de la ligne, affaiblis en dessous, les plus joués au plus près. */
  wall: WallColumn[];
  /** Augments renforcés et affaiblis : trop nombreux pour le mur, qui n'en donne que le compte. */
  augments: { up: number; down: number };
};

const KINDS: PatchRow['kind'][] = ['champion', 'trait', 'item', 'augment'];
const COLUMNS = ['1', '2', '3', '4', '5', '7', 'trait', 'item'];
const hrefs = { champion: unitHref, trait: traitHref, item: itemHref };
const things = { champion: championById, trait: traitById, item: itemById, augment: augmentById };

/** Une règle du jeu, écrite comme un changement : son sens est celui de ses phrases, si elles disent toutes le même. */
function ruleRow({ name, why, extra, encounter }: PatchSystem, locale: string): PatchRow {
  const ways = new Set(extra.map((x) => x.way));
  const [only] = ways;
  const direction = ways.size > 1 ? 'mixed' : only === 'neutral' ? 'text' : only;
  const id = `system-${slugify(name.en)}`;
  return {
    id,
    ref: `system:${id}`,
    anchor: id,
    kind: 'system',
    name: tr(name, locale),
    icon: '',
    href: encounter ? encounterHref(encounter) : null,
    unit: null,
    direction,
    way: wayOf(direction),
    values: [],
    extra: extra.map((x) => ({ way: x.way, text: tr(x.text, locale) })),
    why: why ? tr(why, locale) : null,
    full: null,
    onlyThreeStars: false,
    on: null,
    pending: false,
    pick: null,
    shift: null,
    comps: [],
    holders: [],
    tier: null,
    keys: searchKeys([name.fr, name.en]),
  };
}

export function patchView(diff: PatchDiff, locale: string): PatchView {
  const covered = isCovered(diff);
  const lastDay = stats.meta.to.slice(0, 10);
  // Une seule vue par compo : la page n'en envoie qu'une copie, même citée par vingt changements.
  const views = new Map(comps.map((comp) => [comp.id, compOf(comp, locale)]));
  const among = new Map(diff.changes.map((change) => [change.id, change]));
  const rows = diff.changes.flatMap((change): PatchRow[] => {
    const view = changeView(change.id, locale, among);
    if (!view) return [];
    const own = measured(change);
    const pending = change.on !== undefined && change.on >= lastDay;
    const touched = byPlay.filter((comp) => touches(comp, change)).map((comp) => views.get(comp.id)!);
    const augment = change.kind === 'augment';
    const thing = things[change.kind].get(change.id);
    return [
      {
        ...view,
        id: change.id,
        kind: change.kind,
        href: augment ? `/stats/augments?q=${encodeURIComponent(view.name)}` : hrefs[change.kind as keyof typeof hrefs](change.id),
        unit: change.kind === 'champion' ? unitView(change.id, locale) : null,
        way: wayOf(change.direction),
        on: change.on ? patchDay(change.on, locale) : null,
        pending,
        pick: own?.pick ?? null,
        shift: covered && own && !pending ? shiftOf(own, own.previous) : null,
        comps: touched,
        holders:
          change.kind === 'item'
            ? [...(items.get(change.id)?.holders ?? [])].sort((a, b) => b.n - a.n).slice(0, SHOWN).map((h) => unitView(h.id, locale))
            : [],
        tier: augment ? (augmentById.get(change.id)?.tier ?? null) : null,
        keys: searchKeys([view.name, ...(thing ? otherNames(thing, locale) : []), ...touched.map((c) => c.names.full)]),
      },
    ];
  });
  rows.sort(
    (a, b) =>
      KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) ||
      Number(a.onlyThreeStars) - Number(b.onlyThreeStars) ||
      (b.pick ?? 0) - (a.pick ?? 0) ||
      a.name.localeCompare(b.name, locale),
  );

  rows.push(...(diff.system ?? []).map((rule) => ruleRow(rule, locale)));

  const tile = ({ id, ref, anchor, name, icon, unit }: PatchRow): WallTile => ({ id, ref, anchor, name, icon, unit });
  const column = (row: PatchRow) => (row.kind === 'champion' ? String(row.unit!.cost > 5 ? 7 : row.unit!.cost) : row.kind);
  const solid = rows.filter((row) => row.kind !== 'augment' && row.kind !== 'system');
  const augments = rows.filter((row) => row.kind === 'augment');
  const count = (among: PatchRow[], way: Way) => among.filter((row) => row.way === way).length;
  const lit = (key: string, way: Way) => solid.filter((row) => column(row) === key && row.way === way && !row.onlyThreeStars).map(tile);
  return {
    rows,
    wall: COLUMNS.map((key) => ({ key, up: lit(key, 'up'), down: lit(key, 'down') })),
    counts: { up: count(rows, 'up'), down: count(rows, 'down'), other: count(rows, 'other') },
    augments: { up: count(augments, 'up'), down: count(augments, 'down') },
  };
}
