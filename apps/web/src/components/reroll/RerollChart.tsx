'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import styles from './RerollChart.module.css';

type Point = { gold: number; chance: number };

type Props = {
  points: Point[];
  /** Or choisi : ligne de repère verticale et point sur la courbe. */
  budget: number;
  format: (p: number) => string;
};

/** Espaces autour du tracé, en unités du SVG (= pixels, le SVG est dessiné à sa taille réelle). */
const PAD = { top: 12, right: 16, bottom: 28, left: 40 };
const HEIGHT = 220;
const Y_TICKS = [0, 0.25, 0.5, 0.75, 1];

/**
 * Courbe « chances d'atteindre l'objectif selon l'or dépensé » : une seule série, donc pas de légende
 * (le titre dit ce qui est tracé). Réticule au survol ou au toucher, tableau des valeurs à côté.
 */
export function RerollChart({ points, budget, format }: Props) {
  const t = useTranslations('reroll');
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const maxGold = points[points.length - 1]?.gold ?? 100;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (gold: number) => PAD.left + (gold / maxGold) * plotW;
  const y = (chance: number) => PAD.top + (1 - chance) * plotH;
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.gold).toFixed(1)},${y(p.chance).toFixed(1)}`).join('');
  const area = `${line}L${x(maxGold).toFixed(1)},${y(0)}L${x(0)},${y(0)}Z`;
  const xTicks = Array.from({ length: Math.floor(maxGold / 20) + 1 }, (_, i) => i * 20);
  const budgetPoint = points.find((p) => p.gold === budget) ?? points[0];
  const hovered = hover != null ? points[hover] : null;

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const gold = ((event.clientX - box.left - PAD.left) / plotW) * maxGold;
    const index = Math.round(Math.min(maxGold, Math.max(0, gold)) / (maxGold / (points.length - 1)));
    setHover(index);
  };

  return (
    <div ref={wrap} className={styles.wrap}>
      {width > 0 ? (
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className={styles.svg}
          role="img"
          aria-label={t('chartLabel', { gold: budget, chance: format(budgetPoint.chance) })}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {Y_TICKS.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className={styles.grid} />
              <text x={PAD.left - 8} y={y(tick)} className={styles.yLabel} dominantBaseline="middle" textAnchor="end">
                {format(tick)}
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <text key={tick} x={x(tick)} y={HEIGHT - 8} className={styles.xLabel} textAnchor="middle">
              {tick}
            </text>
          ))}
          <path d={area} className={styles.area} />
          <path d={line} className={styles.line} />

          {/* Repère : l'or choisi, avec son nom et sa valeur. */}
          <line x1={x(budget)} x2={x(budget)} y1={PAD.top} y2={y(0)} className={styles.reference} />
          <text
            x={x(budget) + (x(budget) > width - 90 ? -6 : 6)}
            y={PAD.top + 10}
            className={styles.refLabel}
            textAnchor={x(budget) > width - 90 ? 'end' : 'start'}
          >
            {t('goldValue', { gold: budget })}
          </text>
          <circle cx={x(budgetPoint.gold)} cy={y(budgetPoint.chance)} r={5} className={styles.dot} />

          {hovered ? (
            <g aria-hidden="true">
              <line x1={x(hovered.gold)} x2={x(hovered.gold)} y1={PAD.top} y2={y(0)} className={styles.crosshair} />
              <circle cx={x(hovered.gold)} cy={y(hovered.chance)} r={4} className={styles.dot} />
            </g>
          ) : null}
        </svg>
      ) : (
        <div className={styles.placeholder} />
      )}
      {hovered ? (
        <div
          className={styles.tooltip}
          style={{
            insetInlineStart: `${Math.min(Math.max(x(hovered.gold), 56), Math.max(56, width - 56))}px`,
          }}
          aria-hidden="true"
        >
          <strong className={styles.tipValue}>{format(hovered.chance)}</strong>
          <span className={styles.tipLabel}>{t('goldValue', { gold: hovered.gold })}</span>
        </div>
      ) : null}
    </div>
  );
}
