import { useTranslations } from 'next-intl';
import { gradeTone } from '@/lib/perf';
import type { AxisView } from '@/lib/players/profile';
import styles from './Hexagon.module.css';

/** Sommet n° `i` de l'hexagone (0 : en haut, sens des aiguilles d'une montre), en % du carré. */
function corner(i: number, reach: number) {
  const angle = (i * Math.PI) / 3 - Math.PI / 2;
  const at = (value: number) => Math.round((50 + value * reach * 50) * 100) / 100;
  return { x: at(Math.cos(angle)), y: at(Math.sin(angle)) };
}
const outline = (reach: number[]) => reach.map((r, i) => corner(i, r)).map(({ x, y }) => `${x},${y}`).join(' ');
/** Un joueur au plus bas garde un cœur visible. */
const CORE = 0.1;
const far = (share: number) => CORE + (1 - CORE) * share;

/**
 * Six axes sur un hexagone de LED. Un joueur : la lumière du prisme, et sa note à chaque pointe. Deux joueurs : les
 * deux projecteurs de la scène, et un trait plein contre un trait pointillé. Dessin : les valeurs sont écrites à côté.
 */
export function Hexagon({ shapes, grades = false }: { shapes: AxisView[][]; grades?: boolean }) {
  const t = useTranslations('player.axes');
  const reach = shapes.map((axes) => axes.map((axis) => far(axis.share ?? 0)));
  const [first] = shapes;
  return (
    <div className={styles.figure} data-shapes={shapes.length} aria-hidden="true">
      <svg viewBox="0 0 100 100" className={styles.grid}>
        {[1, 0.75, 0.5, 0.25].map((ring) => (
          <polygon key={ring} points={outline(Array(6).fill(far(ring)))} />
        ))}
        {first.map((axis, i) => (
          <line key={axis.axis} x1="50" y1="50" x2={corner(i, 1).x} y2={corner(i, 1).y} />
        ))}
      </svg>
      {reach.map((r, k) => (
        <span
          key={k}
          className={styles.light}
          data-shape={k}
          style={{ clipPath: `polygon(${r.map((x, i) => corner(i, x)).map(({ x, y }) => `${x}% ${y}%`).join(', ')})` }}
        />
      ))}
      <svg viewBox="0 0 100 100" className={styles.shape}>
        {reach.map((r, k) => (
          <polygon key={k} points={outline(r)} data-shape={k} />
        ))}
      </svg>
      {first.map((axis, i) => (
        <span
          key={axis.axis}
          className={styles.corner}
          data-corner={i}
          data-tone={grades && axis.grade ? gradeTone(axis.grade) : undefined}
          style={{ left: `${corner(i, 1).x}%`, top: `${corner(i, 1).y}%` }}
        >
          {grades && axis.grade ? <b>{axis.grade}</b> : null}
          {t(axis.axis)}
        </span>
      ))}
    </div>
  );
}
