'use client';

import { useId, useRef, useState, type PointerEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Range } from '@/components/ui/Slider';
import { numbers } from '@/lib/format';
import styles from './RollChart.module.css';

export type RollLine = { level: number; label: string; chanceAt: (gold: number) => number };

const STEP = 2;
/** Écart entre deux noms de ligne, en % de la hauteur, pour qu'ils ne se touchent jamais. */
const APART = 14;

/** Place chaque nom au bout de sa ligne, en écartant ceux qui se toucheraient. */
function spread(tops: number[]): number[] {
  const order = tops.map((top, i) => ({ top, i })).sort((a, b) => a.top - b.top);
  for (let i = 1; i < order.length; i++) order[i].top = Math.max(order[i].top, order[i - 1].top + APART);
  const over = (order.at(-1)?.top ?? 0) - 90;
  if (over > 0) for (let i = order.length - 1; i >= 0; i--) order[i].top = Math.min(order[i].top, 90 - (order.length - 1 - i) * APART);
  return order.sort((a, b) => a.i - b.i).map((o) => o.top);
}

/**
 * Chances selon l'or : une ligne par choix, relancer maintenant ou monter d'abord. L'axe de l'or est la glissière :
 * la tirer, ou toucher la courbe, change la question ; au survol, on lit les chances sans rien changer.
 */
export function RollChart({ lines, gold, max, onGold, label }: { lines: RollLine[]; gold: number; max: number; onGold: (gold: number) => void; label: string }) {
  const t = useTranslations('reroll');
  const n = numbers(useLocale());
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<number | null>(null);
  const x = (at: number) => (at / max) * 100;
  const y = (chance: number) => 100 - chance * 100;
  const path = (line: RollLine) =>
    Array.from({ length: max / STEP + 1 }, (_, i) => `${x(i * STEP).toFixed(2)},${y(line.chanceAt(i * STEP)).toFixed(2)}`).join(' ');
  const goldAt = (event: PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    return Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * max);
  };
  const read = over ?? gold;
  // Les noms sont au bout des lignes ; quand on lit tout au bout, ils se rangent à gauche des points au lieu de les cacher.
  const near = read > max * 0.8;
  const end = near ? read : max;
  const tops = spread(lines.map((line) => y(line.chanceAt(end))));
  /** Un repère d'or tous les 10, 25, 50 ou 100, selon la longueur de l'axe. */
  const every = max <= 50 ? 10 : max <= 100 ? 25 : max <= 300 ? 50 : 100;

  return (
    <div className={styles.chart} data-part="courbe">
      <div className={styles.head}>
        <label htmlFor={id}>{t('gold')}</label>
        <output htmlFor={id}>{t('goldValue', { gold })}</output>
      </div>
      <div
        ref={plot}
        role="img"
        aria-label={label}
        className={styles.plot}
        onPointerDown={(event) => {
          if (event.button) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          onGold(goldAt(event));
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) onGold(goldAt(event));
          if (event.pointerType === 'mouse') setOver(goldAt(event));
        }}
        onPointerLeave={() => setOver(null)}
      >
        {[0.25, 0.5, 0.75, 1].map((share) => (
          <span key={share} className={styles.rule} style={{ top: `${y(share)}%` }}>
            {n.percent(share)}
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {lines.length ? <polygon points={`0,100 ${path(lines[0])} 100,100`} /> : null}
          {[...lines].reverse().map((line) => (
            <polyline key={line.level} points={path(line)} data-line={lines.indexOf(line)} />
          ))}
        </svg>
        <span className={styles.gold} style={{ left: `${x(gold)}%` }} />
        {over === null || over === gold ? null : <span className={styles.over} style={{ left: `${x(over)}%` }} />}
        {lines.map((line, i) => (
          <span key={line.level} className={styles.dot} data-line={i} style={{ left: `${x(read)}%`, top: `${y(line.chanceAt(read))}%` }} />
        ))}
        {lines.map((line, i) => (
          <span key={line.level} className={styles.name} data-line={i} data-near={near || undefined} style={{ top: `${tops[i]}%`, right: `${100 - x(end)}%` }}>
            {line.label}
          </span>
        ))}
        {over === null || !lines.length ? null : (
          <span className={styles.tip} data-side={over > max / 2 ? 'left' : undefined} style={{ left: `${x(over)}%` }}>
            <strong>{t('goldValue', { gold: over })}</strong>
            {lines.map((line, i) => (
              <span key={line.level}>
                <i data-line={i} />
                {line.label}
                <b>{n.percent(line.chanceAt(over))}</b>
              </span>
            ))}
          </span>
        )}
      </div>
      <Range id={id} className={styles.axis} value={gold} max={max} said={t('goldValue', { gold })} onChange={onGold} />
      <div className={styles.ticks} aria-hidden="true">
        {Array.from({ length: max / every + 1 }, (_, i) => i * every).map((tick) => (
          <span key={tick} style={{ left: `${x(tick)}%` }}>
            {tick}
          </span>
        ))}
      </div>
    </div>
  );
}
