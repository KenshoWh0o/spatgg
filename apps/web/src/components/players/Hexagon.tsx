import { useTranslations } from 'next-intl';
import type { AxisView } from '@/lib/players/profile';
import styles from './Hexagon.module.css';

/** Sommet n° `i` de l'hexagone (0 : en haut, sens des aiguilles d'une montre), en % du carré. */
function corner(i: number, reach: number) {
  const angle = (i * Math.PI) / 3 - Math.PI / 2;
  const at = (value: number) => Math.round((50 + value * reach * 50) * 100) / 100;
  return { x: at(Math.cos(angle)), y: at(Math.sin(angle)) };
}
const outline = (reach: number[]) =>
  reach
    .map((r, i) => corner(i, r))
    .map(({ x, y }) => `${x},${y}`)
    .join(' ');
/** Un joueur au plus bas garde un cœur visible. */
const CORE = 0.1;
const far = (share: number) => CORE + (1 - CORE) * share;

/**
 * Six axes sur un hexagone, chacun nommé à sa pointe : plus une pointe est loin du centre, plus la note est haute. Deux
 * joueurs : un trait plein et un pointillé. Dessin seulement : les notes sont écrites à côté.
 */
export function Hexagon({ shapes }: { shapes: AxisView[][] }) {
  const t = useTranslations('player.axes');
  return (
    <div className={styles.figure} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        {[1, 2 / 3, 1 / 3].map((ring) => (
          <polygon key={ring} className={styles.ring} points={outline(Array(6).fill(ring))} />
        ))}
        {shapes.map((axes, k) => (
          <polygon key={k} className={styles.shape} data-shape={k} points={outline(axes.map((axis) => far(axis.share ?? 0)))} />
        ))}
      </svg>
      {shapes[0].map((axis, i) => (
        <span key={axis.axis} className={styles.corner} data-corner={i}>
          {t(axis.axis)}
        </span>
      ))}
    </div>
  );
}
