import { useId } from 'react';
import { useTranslations } from 'next-intl';
import type { Grade } from '@/lib/perf';
import styles from './ProfileHexagon.module.css';

export type HexagonAxis = { label: string; grade: Grade; /** Entre 0 et 1. */ value: number };

/*
 * Géométrie reprise de l'aperçu de la charte (unités SVG, pas des pixels) :
 * centre (170, 150), rayon 96, axes dans l'ordre horaire depuis le haut.
 */
const CX = 170;
const CY = 150;
const R = 96;
const LABELS = [
  { x: 170, y: 22, anchor: 'middle' },
  { x: 279.1, y: 85, anchor: 'start' },
  { x: 279.1, y: 211, anchor: 'start' },
  { x: 170, y: 274, anchor: 'middle' },
  { x: 60.9, y: 211, anchor: 'end' },
  { x: 60.9, y: 85, anchor: 'end' },
] as const;

const point = (index: number, radius: number) => {
  const angle = ((index * 60 - 90) * Math.PI) / 180;
  return [CX + radius * Math.cos(angle), CY + radius * Math.sin(angle)] as const;
};
const polygon = (radius: (i: number) => number) =>
  Array.from({ length: 6 }, (_, i) => point(i, radius(i)).map((n) => n.toFixed(1)).join(',')).join(' ');

/**
 * Graphe hexagonal de l'empreinte de jeu : six axes notés de F à S++ (charte : ProfileHexagon).
 * Axes attendus dans l'ordre : Régularité, Conversion, Fin de partie, Agressivité, Polyvalence, Reroll.
 * Se lit sans légende : chaque axe affiche son nom et sa note en lettres.
 */
export function ProfileHexagon({ axes }: { axes: HexagonAxis[] }) {
  const t = useTranslations('ui');
  const gradientId = useId();
  if (axes.length !== 6) throw new Error('ProfileHexagon attend exactement 6 axes');
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const grades = axes.map((axis) => `${axis.label} ${axis.grade}`).join(', ');

  return (
    <svg
      viewBox="-20 0 380 300"
      role="img"
      aria-label={t('hexagonLabel', { grades })}
      className={styles.hexagon}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={styles.stopGold} />
          <stop offset="0.5" className={styles.stopViolet} />
          <stop offset="1" className={styles.stopBlue} />
        </linearGradient>
      </defs>
      {[1 / 3, 2 / 3, 1].map((ring) => (
        <polygon
          key={ring}
          points={polygon(() => R * ring)}
          className={ring === 1 ? styles.ringOuter : styles.ring}
        />
      ))}
      {Array.from({ length: 6 }, (_, i) => {
        const [x, y] = point(i, R);
        return <line key={i} x1={CX} y1={CY} x2={x} y2={y} className={styles.spoke} />;
      })}
      <polygon
        points={polygon((i) => R * clamp(axes[i].value))}
        fill={`url(#${gradientId})`}
        className={styles.shape}
      />
      {axes.map((axis, i) => {
        const [x, y] = point(i, R * clamp(axis.value));
        return <circle key={axis.label} cx={x} cy={y} r={3.5} className={styles.dot} />;
      })}
      {axes.map((axis, i) => (
        <g key={axis.label} aria-hidden="true">
          <text x={LABELS[i].x} y={LABELS[i].y} textAnchor={LABELS[i].anchor} className={styles.axisName}>
            {axis.label}
          </text>
          <text
            x={LABELS[i].x}
            y={LABELS[i].y + 15}
            textAnchor={LABELS[i].anchor}
            className={styles.axisGrade}
          >
            {axis.grade}
          </text>
        </g>
      ))}
    </svg>
  );
}
