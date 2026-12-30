/**
 * Placement proposé d'une équipe sur le plateau (4 rangées de 7 cases ; rangée 0 face à l'adversaire).
 *
 * L'API de Riot ne donne aucune position : ce placement n'est PAS mesuré. Il suit les règles de base du jeu
 * (docs/tft/expertise-tft.md, placement) à partir du rôle et de la portée lus dans les fichiers du jeu :
 * tanks devant, le tank principal au centre ; combattants au corps à corps juste derrière ; unités à distance au
 * fond, le carry dans un coin et ses soutiens près de lui. La page l'annonce comme une proposition.
 */
export const BOARD_ROWS = 4;
export const BOARD_COLS = 7;

export type SeatUnit = {
  id: string;
  /** Rôle donné par le jeu : « APTank », « ADCarry »… */
  role: string | null;
  range: number;
  /** Objets portés en moyenne : les mieux équipés choisissent leur case en premier. */
  items: number;
  /** Porteur principal de la compo : carry ou tank. */
  main: 'carry' | 'tank' | null;
};
export type Seat = { id: string; row: number; col: number };

const CENTER = [3, 2, 4, 1, 5, 0, 6];
const CORNER = [0, 1, 2, 3, 4, 5, 6];
/** Rangées essayées dans l'ordre, selon la place naturelle de l'unité. */
const ROWS: Record<'front' | 'melee' | 'short' | 'back', number[]> = {
  front: [0, 1, 2, 3],
  melee: [1, 0, 2, 3],
  short: [2, 1, 3, 0],
  back: [3, 2, 1, 0],
};
/** Nombre d'unités confortable sur la rangée du fond avant de passer à celle de devant. */
const COMFORT = { front: 5, melee: 7, short: 7, back: 6 };

export type Line = keyof typeof ROWS;

/** Place naturelle d'une unité : première ligne, mêlée juste derrière, courte portée, fond du plateau. */
export function lineOf(unit: Pick<SeatUnit, 'role' | 'range' | 'main'>): Line {
  if (unit.main === 'tank' || unit.role?.endsWith('Tank')) return 'front';
  if (unit.range <= 1) return 'melee';
  return unit.range <= 2 ? 'short' : 'back';
}

/** Première case libre pour cette place naturelle ; null si le plateau est plein. */
export function freeSeat(line: Line, isTaken: (row: number, col: number) => boolean): { row: number; col: number } | null {
  const cols = line === 'back' || line === 'short' ? CORNER : CENTER;
  const rows = ROWS[line];
  const roomy = rows.filter((row, i) => i > 0 || cols.filter((col) => isTaken(row, col)).length < COMFORT[line]);
  const spots = [...roomy, ...rows].flatMap((row) => cols.map((col) => ({ row, col })));
  return spots.find(({ row, col }) => !isTaken(row, col)) ?? null;
}

export function layoutBoard(units: SeatUnit[]): Seat[] {
  const taken = new Set<string>();
  const seats: Seat[] = new Array(units.length);
  const weight = (u: SeatUnit) => (u.main ? 10 : 0) + u.items;
  const order = units.map((unit, index) => ({ unit, index })).sort((a, b) => weight(b.unit) - weight(a.unit) || a.index - b.index);
  for (const { unit, index } of order) {
    const spot = freeSeat(lineOf(unit), (row, col) => taken.has(`${row}-${col}`));
    if (!spot) continue;
    taken.add(`${spot.row}-${spot.col}`);
    seats[index] = { id: unit.id, ...spot };
  }
  return seats.filter(Boolean);
}
