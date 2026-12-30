/**
 * Carte de la méta : toutes les compos sur un seul écran. À droite les plus jouées, en haut les meilleures.
 * Coordonnées de 0 à 1 dans le cadre ; les portraits qui se touchent s'écartent un peu (moins d'un portrait).
 */
export type MapInput = { id: string; perGame: number; avg: number };
export type MapPoint = { id: string; x: number; y: number };
export type MapTick = { value: number; at: number };
export type MapLayout = {
  points: MapPoint[];
  xTicks: MapTick[];
  yTicks: MapTick[];
  /** Largeur du cadre pour une hauteur de 1, et côté d'un portrait dans la même unité. */
  size: { ratio: number; node: number };
};

const SIZE = { ratio: 1.6, node: 0.088 };
const X_TICKS = [0.02, 0.05, 0.1, 0.2, 0.4, 0.8];
const Y_TICKS = [4, 4.25, 4.5, 4.75, 5, 5.5, 6];
/** Échelle verticale qui ouvre le haut : c'est entre les bonnes compos que les écarts comptent. */
const LIFT = 0.62;

export function mapLayout(input: MapInput[]): MapLayout {
  const xs = input.map((p) => Math.log(p.perGame));
  const ys = input.map((p) => p.avg);
  const margin = { x: SIZE.node / SIZE.ratio / 2 + 0.01, y: SIZE.node / 2 + 0.01 };
  const [x0, x1] = spread(Math.min(...xs), Math.max(...xs), 0.4);
  const [y0, y1] = spread(Math.min(...ys), Math.max(...ys), 0.2);
  const px = (perGame: number) => margin.x + ((Math.log(perGame) - x0) / (x1 - x0)) * (1 - 2 * margin.x);
  const py = (avg: number) => margin.y + Math.max(0, (avg - y0) / (y1 - y0)) ** LIFT * (1 - 2 * margin.y);
  const points = input.map((p) => ({ id: p.id, x: px(p.perGame), y: py(p.avg) }));
  const home = points.map((p) => ({ ...p }));

  // Ressorts : chaque paire trop proche s'écarte, chaque point revient doucement vers sa vraie place.
  for (let round = 0; round < 260; round++) {
    const pull = round < 200 ? 0.04 : 0;
    points.forEach((p, i) => {
      p.x += (home[i].x - p.x) * pull;
      p.y += (home[i].y - p.y) * pull;
    });
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const [a, b] = [points[i], points[j]];
        let dx = (b.x - a.x) * SIZE.ratio;
        let dy = b.y - a.y;
        let gap = Math.hypot(dx, dy);
        if (gap >= SIZE.node) continue;
        const push = (SIZE.node - gap) / 2;
        if (gap < 1e-6) {
          // Même place exacte : une direction fixe par paire, pour un dessin identique à chaque calcul.
          const angle = (i * 7 + j * 13) % 360;
          [dx, dy, gap] = [Math.cos(angle), Math.sin(angle), 1];
        }
        const [ux, uy] = [dx / gap, dy / gap];
        a.x -= (ux * push) / SIZE.ratio;
        a.y -= uy * push;
        b.x += (ux * push) / SIZE.ratio;
        b.y += uy * push;
      }
    }
    for (const p of points) {
      p.x = clamp(p.x, margin.x, 1 - margin.x);
      p.y = clamp(p.y, margin.y, 1 - margin.y);
    }
  }
  const yTicks = Y_TICKS.filter((value) => value > y0 && value < y1).map((value) => ({ value, at: py(value) }));
  const xTicks = X_TICKS.map((value) => ({ value, at: px(value) })).filter((t) => t.at >= 0 && t.at <= 1);
  return { points, xTicks, yTicks, size: SIZE };
}

/** Une étendue minimale, pour ne pas étirer un écart insignifiant sur toute la hauteur. */
function spread(min: number, max: number, least: number): [number, number] {
  const missing = Math.max(0, least - (max - min)) / 2;
  return [min - missing, max + missing];
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
