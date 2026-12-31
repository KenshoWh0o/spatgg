'use client';

import { useState, type PointerEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import { numbers } from '@/lib/format';
import { rollingAverage } from '@/lib/players/series';
import styles from './FormCurve.module.css';

export type FormGame = { place: number; comp: string | null; when: string };

const SPANS = [10, 20] as const;
/** La moyenne de toutes les places d'une partie : (1 + 2 + … + 8) / 8. */
const MIDDLE = 4.5;
/** Marge au-dessus et en dessous de la courbe, en places. */
const AIR = 0.25;

/**
 * La forme d'un joueur : la moyenne de ses 10 ou 20 dernières parties, à chaque partie. Plus haut, c'est mieux. `games` :
 * de la plus récente à la plus ancienne. La souris ou le doigt sur la courbe dit la partie visée.
 */
export function FormCurve({ games }: { games: FormGame[] }) {
  const t = useTranslations('player.form');
  const n = numbers(useLocale());
  const [span, setSpan] = useState<(typeof SPANS)[number]>(10);
  const [at, setAt] = useState<number | null>(null);

  const old = [...games].reverse();
  const averages = rollingAverage(
    games.map((g) => g.place),
    span,
  );
  const line = averages.flatMap((avg, i) => (avg === null ? [] : [{ avg, game: old[i] }]));
  const values = line.map((p) => p.avg);
  const best = Math.min(...values);
  const worst = Math.max(...values);
  const top = Math.min(MIDDLE, best) - AIR;
  const height = Math.max(MIDDLE, worst) + AIR - top;
  const x = (i: number) => (line.length > 1 ? (i / (line.length - 1)) * 100 : 100);
  const y = (avg: number) => ((avg - top) / height) * 100;
  const marks = [1, 2, 3, 4, 5, 6, 7, 8].filter((place) => place > top && place < top + height);

  const shown = at === null ? null : line[at];
  const last = line.at(-1);
  const point = shown ?? last;
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    setAt(Math.round(share * (line.length - 1)));
  };

  return (
    <div className={styles.form}>
      <div className={styles.head}>
        <p>
          {shown
            ? t('at', { avg: n.place(shown.avg), when: shown.game.when, place: shown.game.place, comp: shown.game.comp ?? t('noComp') })
            : last
              ? t('now', { span, avg: n.place(last.avg) })
              : t('soon', { span, left: span - games.length })}
        </p>
        <div className={`${controls.segments} ${styles.spans}`} role="group" aria-label={t('span')}>
          {SPANS.map((value) => (
            <button
              key={value}
              type="button"
              className={controls.segment}
              aria-pressed={span === value}
              onClick={() => {
                setSpan(value);
                setAt(null);
              }}
            >
              {t(value === 10 ? 'ten' : 'twenty')}
            </button>
          ))}
        </div>
      </div>
      {last && point ? (
        <>
          <div
            className={styles.plot}
            role="img"
            aria-label={t('curve', { span, from: n.place(line[0].avg), to: n.place(last.avg), best: n.place(best), worst: n.place(worst) })}
          >
            {marks.map((place) => (
              <span key={place} className={styles.mark} style={{ top: `${y(place)}%` }}>
                {place}
              </span>
            ))}
            <div className={styles.area} onPointerMove={follow} onPointerDown={follow} onPointerLeave={() => setAt(null)}>
              <span className={styles.middle} style={{ top: `${y(MIDDLE)}%` }} />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points={line.map((p, i) => `${x(i)},${y(p.avg)}`).join(' ')} />
              </svg>
              {shown ? <span className={styles.cross} style={{ left: `${x(at!)}%` }} /> : null}
              <span className={styles.point} style={{ left: `${x(at ?? line.length - 1)}%`, top: `${y(point.avg)}%` }} />
            </div>
          </div>
          <p className={styles.foot}>{t('line')}</p>
        </>
      ) : null}
    </div>
  );
}
