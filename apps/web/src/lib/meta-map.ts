/**
 * Le graph de la méta : toutes les compos sur un seul dessin. En haut les meilleures, à droite les plus jouées, derrière
 * elles une grille de carrés réguliers. Tout est compté en cases : l'écran décide ensuite de leur taille.
 */
export type MapInput = { id: string; pick: number; avg: number };
export type Tick = { value: number; at: number };
export type Frame = {
  /** Cases pour passer d'une part de joueurs à son double. */
  octave: number;
  /** Écart de place moyenne d'une case. */
  step: number;
  /** Côté d'un portrait, et vide laissé entre deux portraits. */
  node: number;
  gap: number;
};
export type MapLayout = {
  columns: number;
  rows: number;
  xLines: number[];
  yLines: number[];
  xTicks: Tick[];
  yTicks: Tick[];
  points: { id: string; x: number; y: number }[];
};

/** Sur ordinateur des cases larges ; au téléphone, plus de hauteur que de largeur : chaque portrait reste à sa place. */
export const FRAMES = {
  wide: { octave: 3, step: 0.25, node: 0.55, gap: 0.05 },
  phone: { octave: 1, step: 0.2, node: 0.48, gap: 0.04 },
} as const satisfies Record<string, Frame>;

/** Une part de joueurs qui tombe sur un trait : les autres graduations la doublent ou la divisent par deux. */
const ROUND = 0.01;
/** Tours de calcul, dont les derniers sans rappel vers la vraie place : plus rien ne se touche. */
const ROUNDS = 800;
const PULLED = 640;
const PULL = 0.03;

const round = (value: number) => Math.round(value * 1e6) / 1e6;
/** Les bords tombent au milieu d'une case : les traits dépassent d'une demi-case, comme un morpion. */
const before = (value: number) => Math.floor(value - 0.5) + 0.5;
const after = (value: number) => Math.ceil(value + 0.5) - 0.5;

export function mapLayout(input: readonly MapInput[], frame: Frame): MapLayout {
  if (!input.length) return { columns: 0, rows: 0, xLines: [], yLines: [], xTicks: [], yTicks: [], points: [] };
  const edge = frame.node / 2 + frame.gap / 2;
  const across = input.map((p) => frame.octave * Math.log2(p.pick / ROUND));
  const down = input.map((p) => p.avg / frame.step);
  const [x0, x1] = [before(Math.min(...across) - edge), after(Math.max(...across) + edge)];
  const [y0, y1] = [before(Math.min(...down) - edge), after(Math.max(...down) + edge)];
  const [columns, rows] = [x1 - x0, y1 - y0];

  const points = spread(
    input.map((p, i) => ({ id: p.id, x: across[i] - x0, y: down[i] - y0 })),
    frame.node + frame.gap,
    { left: edge, right: columns - edge, top: edge, bottom: rows - edge },
  );
  const lines = (count: number) => Array.from({ length: count }, (_, i) => i + 0.5);
  const xTicks: Tick[] = [];
  for (let k = Math.ceil(x0 / frame.octave); k * frame.octave < x1; k++) xTicks.push({ value: ROUND * 2 ** k, at: k * frame.octave - x0 });
  return {
    columns,
    rows,
    xLines: lines(columns),
    yLines: lines(rows),
    xTicks,
    yTicks: lines(rows).map((at) => ({ value: round((y0 + at) * frame.step), at })),
    points: points.map((p) => ({ id: p.id, x: round(p.x), y: round(p.y) })),
  };
}

type Point = { id: string; x: number; y: number };

/** Deux portraits qui se touchent s'écartent par le côté le plus court ; chacun est rappelé vers sa vraie place. */
function spread(home: Point[], side: number, edge: { left: number; right: number; top: number; bottom: number }): Point[] {
  const points = home.map((p) => ({ ...p }));
  for (let turn = 0; turn < ROUNDS; turn++) {
    if (turn < PULLED) {
      points.forEach((p, i) => {
        p.x += (home[i].x - p.x) * PULL;
        p.y += (home[i].y - p.y) * PULL;
      });
    }
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const [a, b] = [points[i], points[j]];
        const wide = side - Math.abs(b.x - a.x);
        const high = side - Math.abs(b.y - a.y);
        if (wide <= 0 || high <= 0) continue;
        const axis = wide < high ? 'x' : 'y';
        const push = (Math.min(wide, high) / 2) * (b[axis] < a[axis] ? -1 : 1);
        a[axis] -= push;
        b[axis] += push;
      }
    }
    for (const p of points) {
      p.x = Math.min(Math.max(p.x, edge.left), edge.right);
      p.y = Math.min(Math.max(p.y, edge.top), edge.bottom);
    }
  }
  return points;
}
