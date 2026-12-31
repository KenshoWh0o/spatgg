'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Portrait } from '@/components/stage/Portrait';
import { Link } from '@/i18n/navigation';
import type { CompRows } from '@/lib/comp-rows';
import { numbers } from '@/lib/format';
import type { MapLayout } from '@/lib/meta-map';
import { useWide } from '@/lib/screen';
import { CompRow } from './CompRow';
import styles from './MetaMap.module.css';

const share = (part: number, whole: number) => `${Math.round((part / whole) * 1e5) / 1e3}%`;

/**
 * Toutes les compos sur une grille de carrés : en haut celles qui finissent le mieux, à droite les plus jouées. Un filtre
 * cache des compos, il n'en déplace aucune. Ordinateur : un clic ouvre la fiche. Téléphone : un premier appui montre la
 * compo au-dessus de la barre, un second (sur elle ou sur son portrait) ouvre sa fiche.
 */
export function MetaMap({ rows, units, items, maps, previous }: CompRows & { maps: { wide: MapLayout; phone: MapLayout }; previous: string | null }) {
  const t = useTranslations('metaPage');
  const locale = useLocale();
  const n = numbers(locale);
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const parts = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
  const wide = useWide();
  const { columns, rows: high, xLines, yLines, xTicks, yTicks, points } = maps[wide ? 'wide' : 'phone'];
  const at = new Map(points.map((p) => [p.id, p]));
  const [picked, setPicked] = useState<string | null>(null);
  const card = useRef<HTMLUListElement>(null);
  const shown = wide ? undefined : rows.find((row) => row.id === picked);

  // Toucher ailleurs, ou Échap : la compo montrée s'en va.
  useLayoutEffect(() => {
    if (!picked) return;
    const outside = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest('[data-graph] a') && !card.current?.contains(target)) setPicked(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPicked(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [picked]);

  return (
    <figure className={styles.figure}>
      <div className={styles.graph} data-graph="">
        <p className={styles.title}>{t('axisY')}</p>
        <div className={styles.plot} style={{ '--columns': columns, '--rows': high } as CSSProperties}>
          {xLines.map((line) => (
            <i key={line} className={styles.across} data-line="x" style={{ left: share(line, columns) }} />
          ))}
          {yLines.map((line) => (
            <i key={line} className={styles.down} data-line="y" style={{ top: share(line, high) }} />
          ))}
          {yTicks.map((tick) => (
            <span key={tick.value} className={styles.y} style={{ top: share(tick.at, high) }} aria-hidden="true">
              {plain.format(tick.value)}
            </span>
          ))}
          {xTicks.map((tick) => (
            <span key={tick.value} className={styles.x} style={{ left: share(tick.at, columns) }} aria-hidden="true">
              {parts.format(tick.value)}
            </span>
          ))}
          <ul aria-label={t('mapTitle')}>
            {rows.map((row) => {
              const point = at.get(row.id);
              if (!point) return null;
              const name = row.trait ? `${row.lead} ${row.trait}` : row.lead;
              const says = t('pointLabel', { name, avg: n.place(row.avg), pick: n.percent(row.pick) });
              return (
                <li key={row.id} style={{ left: share(point.x, columns), top: share(point.y, high) }} data-light={row.tier}>
                  <Link
                    href={`/meta/${row.id}`}
                    className={styles.node}
                    data-comp={row.id}
                    data-picked-point={row.id === shown?.id || undefined}
                    data-tip={wide ? `text:${says}` : undefined}
                    onClick={(event) => {
                      if (wide || picked === row.id) return;
                      event.preventDefault();
                      setPicked(row.id);
                    }}
                  >
                    <span className="sr-only">{says}</span>
                    <Portrait unit={{ id: row.carry, ...units[row.carry] }} tip={false} named={false} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <p className={styles.unit}>{t('axisX')}</p>
      </div>
      <figcaption className={styles.text}>{t('mapText')}</figcaption>
      {shown ? (
        <ul ref={card} className={styles.card} data-picked="">
          <CompRow row={shown} units={units} items={items} sort="avg" previous={previous} />
        </ul>
      ) : null}
    </figure>
  );
}
