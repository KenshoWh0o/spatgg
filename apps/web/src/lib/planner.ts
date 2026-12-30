/**
 * Logique du planificateur, sans interface : comptes de traits, paliers actifs, place occupée, code d'équipe,
 * adresse du plateau, champions qui complètent un trait, compo la plus proche.
 * Règles reprises des données du set (packages/game-data) : un champion compte une fois par trait,
 * K/DA compte les niveaux d'étoiles, Collab (variable d'une partie à l'autre) n'est pas compté.
 */
import { decodeTeamCode, encodeTeamCode, TEAM_CODE_SLOTS } from '@spatgg/game-data/team-code';
import type { Tier } from '@spatgg/stats';
import { BOARD_COLS, BOARD_ROWS, freeSeat, layoutBoard, lineOf } from './board-layout';

export { BOARD_COLS, BOARD_ROWS };
export const BOARD_CELLS = BOARD_ROWS * BOARD_COLS;

export type PlannerChampion = {
  id: string;
  name: string;
  cost: number;
  traits: string[];
  forms: string[];
  icon: string;
  code: number | null;
  role: string | null;
  range: number;
};

export type PlannerTier = { minUnits: number; style: number };

export type PlannerTrait = {
  id: string;
  name: string;
  /** Ses autres noms, pour la recherche. */
  alias?: string;
  icon: string;
  tiers: PlannerTier[];
  countsStars: boolean;
  variable: boolean;
  unique: boolean;
};

export type Stars = 1 | 2 | 3;
export type BoardUnit = { id: string; stars: Stars; form?: string; items?: string[] };
export type Board = (BoardUnit | null)[];
/** Objets que porte un champion, au plus. */
export const MAX_ITEMS = 3;
/** Emblème → trait qu'il donne. */
export type Emblems = ReadonlyMap<string, string>;
const NO_EMBLEM: Emblems = new Map();

export type TraitState = {
  trait: PlannerTrait;
  count: number;
  /** Indice du palier atteint (-1 : aucun). */
  active: number;
  style: number;
};

/** Champions qui occupent deux places dans l'équipe (données communautaires du planificateur). */
export const DOUBLE_SLOT = new Set(['DA_BaronNashor19']);

export const emptyBoard = (): Board => Array.from({ length: BOARD_CELLS }, () => null);

/** Traits d'une unité posée, en tenant compte de la forme choisie (Séraphine). */
export function unitTraits(unit: Pick<BoardUnit, 'form'>, champion: PlannerChampion): string[] {
  if (!champion.forms.length) return champion.traits;
  const form = unit.form && champion.forms.includes(unit.form) ? unit.form : champion.forms[0];
  return [...champion.traits.filter((t) => !champion.forms.includes(t)), form];
}

/** L'unité peut-elle prendre cet objet ? Trois au plus, et pas l'emblème d'un trait qu'elle a déjà (règle du jeu). */
export function canHold(
  unit: BoardUnit,
  item: string,
  { champions, emblems }: { champions: ReadonlyMap<string, PlannerChampion>; emblems: Emblems },
): boolean {
  const held = unit.items ?? [];
  if (held.length >= MAX_ITEMS) return false;
  const trait = emblems.get(item);
  const champion = champions.get(unit.id);
  if (!trait || !champion) return true;
  return !unitTraits(unit, champion).includes(trait) && !held.some((other) => emblems.get(other) === trait);
}

/** Unités de chaque trait : celles qui l'ont, et celles à qui un emblème le donne. */
function countTraits(
  board: Board,
  champions: ReadonlyMap<string, PlannerChampion>,
  traits: ReadonlyMap<string, PlannerTrait>,
  emblems: Emblems,
): Map<string, number> {
  // Un champion posé plusieurs fois compte une fois, avec son plus haut niveau d'étoiles et tous ses emblèmes.
  const distinct = new Map<string, { best: BoardUnit; items: string[] }>();
  for (const unit of board) {
    if (!unit) continue;
    const seen = distinct.get(unit.id);
    const items = [...(seen?.items ?? []), ...(unit.items ?? [])];
    distinct.set(unit.id, { best: seen && seen.best.stars >= unit.stars ? seen.best : unit, items });
  }
  const counts = new Map<string, number>();
  for (const { best, items } of distinct.values()) {
    const champion = champions.get(best.id);
    if (!champion) continue;
    const given = items.flatMap((item) => emblems.get(item) ?? []);
    for (const id of new Set([...unitTraits(best, champion), ...given])) {
      const trait = traits.get(id);
      if (!trait || trait.variable) continue;
      counts.set(id, (counts.get(id) ?? 0) + (trait.countsStars ? best.stars : 1));
    }
  }
  return counts;
}

/** Indice du palier atteint avec ce nombre d'unités (-1 : aucun). */
const tierAt = (trait: PlannerTrait, count: number) => trait.tiers.findLastIndex((tier) => count >= tier.minUnits);

export function computeTraits(
  board: Board,
  champions: ReadonlyMap<string, PlannerChampion>,
  traits: ReadonlyMap<string, PlannerTrait>,
  emblems: Emblems = NO_EMBLEM,
): TraitState[] {
  const counts = countTraits(board, champions, traits, emblems);
  const states: TraitState[] = [];
  for (const [id, count] of counts) {
    const trait = traits.get(id)!;
    const active = tierAt(trait, count);
    states.push({ trait, count, active, style: active >= 0 ? trait.tiers[active].style : 0 });
  }
  // Ordre du jeu : traits actifs d'abord, du plus haut palier au plus bas ; les traits uniques
  // (un seul champion) après les autres traits actifs.
  const rank = (s: TraitState) => (s.trait.unique ? 0.5 : s.style);
  return states.sort(
    (a, b) =>
      Number(b.active >= 0) - Number(a.active >= 0) ||
      rank(b) - rank(a) ||
      b.count - a.count ||
      a.trait.name.localeCompare(b.trait.name),
  );
}

/** Places occupées dans l'équipe (Baron Nashor en prend deux). */
export function teamSize(board: Board): number {
  return board.reduce((n, unit) => n + (unit ? (DOUBLE_SLOT.has(unit.id) ? 2 : 1) : 0), 0);
}

/** Niveau nécessaire pour poser ce plateau : chaque objet du Tacticien (`extra`) donne une place de plus. */
export function levelFor(board: Board, extra: ReadonlySet<string>): number {
  const given = board.flatMap((unit) => unit?.items ?? []).filter((item) => extra.has(item)).length;
  return Math.max(0, teamSize(board) - given);
}

/** Or nécessaire pour acheter ce plateau, sans compter les relances : trois exemplaires par étoile gagnée. */
export const boardCost = (board: Board, champions: ReadonlyMap<string, PlannerChampion>): number =>
  board.reduce((sum, unit) => sum + (unit ? (champions.get(unit.id)?.cost ?? 0) * 3 ** (unit.stars - 1) : 0), 0);

/** Case où poser un champion qu'on ajoute, selon son rôle et sa portée ; -1 si le plateau est plein. */
export function cellFor(board: Board, champion: Pick<PlannerChampion, 'role' | 'range'>): number {
  const spot = freeSeat(lineOf({ ...champion, main: null }), (row, col) => board[row * BOARD_COLS + col] !== null);
  return spot ? spot.row * BOARD_COLS + spot.col : -1;
}

/** Une équipe sans positions (code du jeu, plateau d'une partie), posée comme on la placerait. */
export function placeTeam(units: BoardUnit[], champions: ReadonlyMap<string, Pick<PlannerChampion, 'role' | 'range'>>): Board {
  const known = units.filter((unit) => champions.has(unit.id)).slice(0, BOARD_CELLS);
  const most = Math.max(...known.map((unit) => unit.items?.length ?? 0), 0);
  const seats = layoutBoard(
    known.map((unit) => {
      const { role, range } = champions.get(unit.id)!;
      const items = unit.items?.length ?? 0;
      // Le mieux équipé choisit sa case en premier : le carry dans un coin, le tank au centre.
      const main = items > 0 && items === most ? (role?.endsWith('Tank') ? 'tank' : 'carry') : null;
      return { id: unit.id, role, range, items, main } as const;
    }),
  );
  const board = emptyBoard();
  seats.forEach(({ row, col }, i) => (board[row * BOARD_COLS + col] = known[i]));
  return board;
}

export type ExportResult = { code: string | null; missing: string[]; overflow: string[] };

/** Code du planificateur du jeu : champions distincts, dans l'ordre du plateau, 10 au plus. */
export function exportTeam(
  board: Board,
  champions: ReadonlyMap<string, PlannerChampion>,
  setCoreName: string,
): ExportResult {
  const seen = new Set<string>();
  const codes: number[] = [];
  const missing: string[] = [];
  const overflow: string[] = [];
  for (const unit of board) {
    if (!unit || seen.has(unit.id)) continue;
    seen.add(unit.id);
    const champion = champions.get(unit.id);
    if (!champion) continue;
    if (champion.code == null) missing.push(champion.name);
    else if (codes.length >= TEAM_CODE_SLOTS) overflow.push(champion.name);
    else codes.push(champion.code);
  }
  return { code: codes.length ? encodeTeamCode(codes, setCoreName) : null, missing, overflow };
}

/** Lit un code collé et pose les champions reconnus sur un plateau vide. */
export function importTeam(
  input: string,
  champions: PlannerChampion[],
  setCoreName: string,
): Board {
  const decoded = decodeTeamCode(input);
  if (decoded.setCoreName !== setCoreName) throw new Error('set');
  const byCode = new Map(champions.map((c) => [c.code, c]));
  const team = decoded.codes.flatMap((code): BoardUnit[] => {
    const champion = byCode.get(code);
    return champion ? [{ id: champion.id, stars: 1 }] : [];
  });
  return placeTeam(team, new Map(champions.map((c) => [c.id, c])));
}

/* ---------- Adresse ---------- */

/** Dans l'adresse, les unités sont séparées par des virgules et leurs champs par des points ; « ~ » marque la forme. */
const shorten = (id: string) => id.replace(/^DA_/, '');
type Known = { has(id: string): boolean };
const expand = (text: string, known: Known) => [`DA_${text}`, text].find((id) => known.has(id));

/** Le plateau en une ligne : `Jax19.3.2.GuinsoosRageblade` = Jax, case 3, 2 étoiles, avec cet objet. */
export const writeBoard = (board: Board): string =>
  board
    .flatMap((unit, cell) =>
      unit
        ? [[shorten(unit.id), cell, unit.stars, ...(unit.form ? [`~${shorten(unit.form)}`] : []), ...(unit.items ?? []).map(shorten)].join('.')]
        : [],
    )
    .join(',');

/** Relit une adresse. Ce qui n'existe pas (autre set, adresse abîmée) est laissé de côté. */
export function readBoard(text: string, known: { units: ReadonlyMap<string, PlannerChampion>; items: Known }): Board {
  const board = emptyBoard();
  for (const part of text.split(',')) {
    const [name, at, level, ...rest] = part.split('.');
    const id = expand(name, known.units);
    const cell = at ? Number(at) : NaN;
    if (!id || !Number.isInteger(cell) || cell < 0 || cell >= BOARD_CELLS || board[cell]) continue;
    const unit: BoardUnit = { id, stars: level === '2' ? 2 : level === '3' ? 3 : 1 };
    const form = rest.find((x) => x.startsWith('~'))?.slice(1);
    const full = known.units.get(id)!.forms.find((x) => shorten(x) === form);
    if (full) unit.form = full;
    const items = rest.flatMap((x) => expand(x, known.items) ?? []).slice(0, MAX_ITEMS);
    if (items.length) unit.items = items;
    board[cell] = unit;
  }
  return board;
}

/* ---------- Et maintenant ? ---------- */

export type Gain = { trait: string; minUnits: number; style: number };
export type NextUnit = { id: string; gains: Gain[] };

/** Champions absents du plateau qui feraient passer au moins un trait au palier suivant, les plus utiles d'abord. */
export function nextUnits(
  board: Board,
  champions: PlannerChampion[],
  byId: ReadonlyMap<string, PlannerChampion>,
  traits: ReadonlyMap<string, PlannerTrait>,
  emblems: Emblems = NO_EMBLEM,
): NextUnit[] {
  const counts = countTraits(board, byId, traits, emblems);
  const placed = new Set(board.flatMap((unit) => unit?.id ?? []));
  const weight = (x: { gains: Gain[] }) => x.gains.reduce((sum, g) => sum + g.style, 0);
  return champions
    .filter((c) => !placed.has(c.id))
    .map((c) => ({
      id: c.id,
      cost: c.cost,
      gains: unitTraits({}, c).flatMap((id): Gain[] => {
        const trait = traits.get(id);
        if (!trait || trait.variable || trait.unique) return [];
        const count = counts.get(id) ?? 0;
        const next = tierAt(trait, count + 1);
        return next > tierAt(trait, count) ? [{ trait: id, minUnits: trait.tiers[next].minUnits, style: trait.tiers[next].style }] : [];
      }),
    }))
    .filter((x) => x.gains.length > 0)
    .sort((a, b) => b.gains.length - a.gains.length || weight(b) - weight(a) || a.cost - b.cost || (a.id < b.id ? -1 : 1))
    .map(({ id, gains }) => ({ id, gains }));
}

/* ---------- Données de la page ---------- */

export type PlannerItem = {
  name: string;
  /** Ses autres noms, pour la recherche. */
  alias?: string;
  icon: string;
  kind: 'standard' | 'emblem' | 'artifact' | 'radiant' | 'other';
  /** Emblème : le trait qu'il donne. */
  trait?: string;
};
/** `href` : sa fiche ; `gear` : objets les plus portés ; `trio` : ses trois objets ensemble les plus joués. */
export type PoolChampion = PlannerChampion & { href: string; gear: string[]; trio: string[] };
/** `start` : son plateau de référence, écrit comme dans l'adresse. */
export type PlannerComp = RefComp & { lead: string; trait: string | null; tier: Tier; avg: number; carry: string; start: string };
export type PlannerData = {
  setCore: string;
  champions: PoolChampion[];
  traits: PlannerTrait[];
  items: Record<string, PlannerItem>;
  /** Objets qui donnent une place de plus dans l'équipe. */
  extra: string[];
  /** De la meilleure à la moins bonne. */
  comps: PlannerComp[];
};

export type PlannerIndex = {
  units: ReadonlyMap<string, PoolChampion>;
  traits: ReadonlyMap<string, PlannerTrait>;
  items: ReadonlyMap<string, PlannerItem>;
  emblems: Emblems;
  extra: ReadonlySet<string>;
};
export const plannerIndex = (data: PlannerData): PlannerIndex => ({
  units: new Map(data.champions.map((c) => [c.id, c])),
  traits: new Map(data.traits.map((t) => [t.id, t])),
  items: new Map(Object.entries(data.items)),
  emblems: new Map(Object.entries(data.items).flatMap(([id, item]) => (item.kind === 'emblem' && item.trait ? [[id, item.trait]] : []))),
  extra: new Set(data.extra),
});

/** Plateau demandé par l'adresse : `b` (complet), ou `team`, un code du jeu (les liens d'avant). Sinon, plateau vide. */
export function askedBoard(params: Pick<URLSearchParams, 'get'>, data: PlannerData, index: PlannerIndex): Board {
  const team = params.get('team');
  if (!params.get('b') && team) {
    try {
      return importTeam(team, data.champions, data.setCore);
    } catch {
      return emptyBoard();
    }
  }
  return readBoard(params.get('b') ?? '', index);
}

/** Compo de référence : pour chaque champion, part de ses plateaux qui l'ont et nombre moyen d'objets. */
export type RefComp = { id: string; units: [id: string, freq: number, items: number][] };

/** Sous cette ressemblance (cosinus), on ne nomme aucune compo. */
const LIKE = 0.5;

/**
 * Compo la plus proche du plateau : les champions, pesés par les objets qu'ils portent dès qu'il y en a sur le plateau.
 * Vérifié sur 6 266 plateaux finaux du 19.2 : la même compo que le moteur de stats 91 fois sur 100 avec les champions
 * seuls, 96 avec leurs objets, 88 avec les quatre champions les mieux équipés seulement.
 */
export function closestComp<C extends RefComp>(board: Board, refs: readonly C[]): { comp: C; id: string; sim: number } | null {
  const units = board.filter((unit) => unit !== null);
  const dressed = units.some((unit) => unit.items?.length);
  const mine = new Map<string, number>();
  for (const { id, items = [] } of units) mine.set(id, Math.max(mine.get(id) ?? 0, 1 + items.length));
  const size = Math.hypot(...mine.values());
  let best: { comp: C; id: string; sim: number } | null = null;
  for (const comp of refs) {
    const weights = comp.units.map(([id, freq, items]) => [id, dressed ? freq * (1 + items) : freq] as const);
    const shared = weights.reduce((sum, [id, w]) => sum + w * (mine.get(id) ?? 0), 0);
    const sim = shared / size / Math.hypot(...weights.map(([, w]) => w));
    if (sim >= LIKE && sim > (best?.sim ?? 0)) best = { comp, id: comp.id, sim };
  }
  return best;
}

/** Champions que cette compo joue sur au moins `min` de ses plateaux et qui ne sont pas posés, du plus joué au moins joué. */
export function missingFrom(board: Board, comp: RefComp, min: number): { id: string; freq: number }[] {
  const placed = new Set(board.flatMap((unit) => unit?.id ?? []));
  return comp.units
    .filter(([id, freq]) => freq >= min && !placed.has(id))
    .map(([id, freq]) => ({ id, freq }))
    .sort((a, b) => b.freq - a.freq);
}

/** Part des plateaux d'une compo sous laquelle un champion n'y est qu'un hasard de partie. */
const PLAYED = 0.12;
export type Suggestion = NextUnit & { freq: number | null };

/**
 * Le champion à ajouter : d'abord ceux que jouent les plateaux de la compo la plus proche (`freq` : leur part), puis
 * ceux qui font monter un trait. `gains` dit, pour chacun, les traits qui passeraient un palier.
 */
export function suggest(board: Board, comp: RefComp | null, champions: PlannerChampion[], index: PlannerIndex): Suggestion[] {
  const next = nextUnits(board, champions, index.units, index.traits, index.emblems);
  const gains = new Map(next.map((x) => [x.id, x.gains]));
  const played = comp ? missingFrom(board, comp, PLAYED) : [];
  const known = new Set(played.map((x) => x.id));
  return [
    ...played.map(({ id, freq }) => ({ id, freq, gains: gains.get(id) ?? [] })),
    ...next.filter((x) => !known.has(x.id)).map((x) => ({ ...x, freq: null })),
  ];
}
