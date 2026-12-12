/**
 * Logique du planificateur, sans interface : comptes de traits, paliers actifs, place occupée, code d'équipe.
 * Règles reprises des données du set (packages/game-data) : un champion compte une fois par trait,
 * K/DA compte les niveaux d'étoiles, Collab (variable d'une partie à l'autre) n'est pas compté.
 */
import { decodeTeamCode, encodeTeamCode, TEAM_CODE_SLOTS } from '@spatgg/game-data/team-code';

export const BOARD_ROWS = 4;
export const BOARD_COLS = 7;
export const BOARD_CELLS = BOARD_ROWS * BOARD_COLS;

export type PlannerChampion = {
  id: string;
  name: string;
  cost: number;
  traits: string[];
  forms: string[];
  icon: string;
  code: number | null;
};

export type PlannerTier = { minUnits: number; style: number; exact: boolean; range: [number, number] };

export type PlannerTrait = {
  id: string;
  name: string;
  icon: string;
  tiers: PlannerTier[];
  tierTotal: number | null;
  countsStars: boolean;
  variable: boolean;
  unique: boolean;
};

export type BoardUnit = { id: string; stars: 1 | 2 | 3; form?: string };
export type Board = (BoardUnit | null)[];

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
export function unitTraits(unit: BoardUnit, champion: PlannerChampion): string[] {
  if (!champion.forms.length) return champion.traits;
  const form = unit.form && champion.forms.includes(unit.form) ? unit.form : champion.forms[0];
  return [...champion.traits.filter((t) => !champion.forms.includes(t)), form];
}

export function computeTraits(
  board: Board,
  champions: Map<string, PlannerChampion>,
  traits: Map<string, PlannerTrait>,
): TraitState[] {
  // Un champion posé plusieurs fois compte une fois, avec son plus haut niveau d'étoiles.
  const distinct = new Map<string, BoardUnit>();
  for (const unit of board) {
    if (!unit) continue;
    const prev = distinct.get(unit.id);
    if (!prev || unit.stars > prev.stars) distinct.set(unit.id, unit);
  }
  const counts = new Map<string, number>();
  for (const unit of distinct.values()) {
    const champion = champions.get(unit.id);
    if (!champion) continue;
    for (const id of unitTraits(unit, champion)) {
      const trait = traits.get(id);
      if (!trait || trait.variable) continue;
      counts.set(id, (counts.get(id) ?? 0) + (trait.countsStars ? unit.stars : 1));
    }
  }
  const states: TraitState[] = [];
  for (const [id, count] of counts) {
    const trait = traits.get(id)!;
    let active = -1;
    trait.tiers.forEach((tier, i) => {
      if (count >= tier.minUnits) active = i;
    });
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

/** Places occupées dans l'équipe (Baron Nashor en prend deux) : c'est le niveau nécessaire. */
export function teamSize(board: Board): number {
  return board.reduce((n, unit) => n + (unit ? (DOUBLE_SLOT.has(unit.id) ? 2 : 1) : 0), 0);
}

/** Case où poser un champion : rangée avant pour les unités de première ligne, sinon rangée arrière. */
export function firstFreeCell(board: Board, frontline: boolean): number {
  const order: number[] = [];
  const rows = frontline ? [0, 1, 2, 3] : [3, 2, 1, 0];
  for (const r of rows) for (let c = 0; c < BOARD_COLS; c++) order.push(r * BOARD_COLS + c);
  return order.find((i) => !board[i]) ?? -1;
}

export type ExportResult = { code: string | null; missing: string[]; overflow: string[] };

/** Code du planificateur du jeu : champions distincts, dans l'ordre du plateau, 10 au plus. */
export function exportTeam(
  board: Board,
  champions: Map<string, PlannerChampion>,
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
  isFrontline: (c: PlannerChampion) => boolean,
): Board {
  const decoded = decodeTeamCode(input);
  if (decoded.setCoreName !== setCoreName) throw new Error('set');
  const byCode = new Map(champions.filter((c) => c.code != null).map((c) => [c.code!, c]));
  let board = emptyBoard();
  for (const code of decoded.codes) {
    const champion = byCode.get(code);
    if (!champion) continue;
    const cell = firstFreeCell(board, isFrontline(champion));
    if (cell < 0) break;
    board = board.map((u, i) => (i === cell ? { id: champion.id, stars: 1 } : u));
  }
  return board;
}
