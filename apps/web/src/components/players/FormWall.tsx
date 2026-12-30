'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { rollingAverage } from '@/lib/players/series';
import styles from './FormWall.module.css';

export type WallGame = { id: string; place: number; comp: string | null; when: string; href: string };

/** Colonnes du mur. Un joueur qui a moins de parties laisse des colonnes éteintes, à gauche. */
const COLUMNS = 60;
const SPANS = [10, 20] as const;

/**
 * La forme d'un joueur sur un mur de LED : une colonne par partie, de la plus ancienne à la dernière, d'autant plus
 * haute que la place est bonne. Le trait clair est la moyenne des 10 ou 20 dernières parties à ce moment-là.
 */
export function FormWall({ games }: { games: WallGame[] }) {
  const t = useTranslations('player.form');
  const n = numbers(useLocale());
  const [span, setSpan] = useState<(typeof SPANS)[number]>(10);
  const [pointed, setPointed] = useState<WallGame | null>(null);

  const line = rollingAverage(
    games.map((g) => g.place),
    span,
  );
  const old = [...games].reverse().map((game, i) => ({ game, average: line[i] }));
  const shown = old.slice(-COLUMNS);
  const now = line.at(-1);

  return (
    <div className={styles.form}>
      <div className={styles.head}>
        <p className={styles.readout}>
          {pointed
            ? t('at', { place: pointed.place, comp: pointed.comp ?? t('noComp'), when: pointed.when })
            : now != null
              ? t('now', { span, avg: n.place(now) })
              : t('soon', { span, left: span - games.length })}
        </p>
        <div className={controls.segments} role="group" aria-label={t('span')}>
          {SPANS.map((value) => (
            <button key={value} type="button" className={controls.segment} aria-pressed={span === value} onClick={() => setSpan(value)}>
              {t(value === 10 ? 'ten' : 'twenty')}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only">{t('list', { places: old.map(({ game }) => game.place).join(', ') })}</p>
      {/* Raccourci à la souris et au doigt ; au clavier et à la voix, la liste des parties dit la même chose. */}
      <div className={styles.wall} aria-hidden="true" onPointerLeave={() => setPointed(null)}>
        {Array.from({ length: COLUMNS - shown.length }, (_, i) => (
          <span key={`off-${i}`} className={styles.col}>
            <span className={styles.cells} />
          </span>
        ))}
        {shown.map(({ game, average }) => (
          <Link
            key={game.id}
            href={game.href}
            prefetch={false}
            tabIndex={-1}
            className={styles.col}
            data-tone={game.place}
            onPointerEnter={() => setPointed(game)}
          >
            <span className={styles.cells} style={{ ['--lit' as string]: (9 - game.place) / 8 }} />
            {average != null ? <span className={styles.average} style={{ ['--at' as string]: (9 - average) / 8 }} /> : null}
          </Link>
        ))}
        <span className={styles.half} />
      </div>
      <div className={styles.foot} aria-hidden="true">
        <span>{t('oldest')}</span>
        <span>{t('line')}</span>
        <span>{t('latest')}</span>
      </div>
    </div>
  );
}
