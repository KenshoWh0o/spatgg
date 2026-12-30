import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { hasDivision, isRank, rankBands, rankScore } from '@/lib/players/rank';
import type { RankEntry } from '@/lib/players/types';
import { numbers } from '@/lib/format';
import styles from './RankCurve.module.css';

/** Courbe de LP sur une seule échelle ; les bandes colorées sont les rangs traversés. */
export function RankCurve({ entries }: { entries: RankEntry[] }) {
  const t = useTranslations('player');
  const format = useFormatter();
  const n = numbers(useLocale());
  const name = (e: RankEntry) => {
    const tier = isRank(e.tier) ? t(`ranks.${e.tier}`) : e.tier;
    return t('rank', { rank: hasDivision(e.tier) ? `${tier} ${e.division}` : tier, lp: n.count(e.lp) });
  };
  const day = (at: number) => format.dateTime(new Date(at), { day: 'numeric', month: 'long' });
  const { low, high, bands } = rankBands(entries);
  const [first, last] = [entries[0], entries[entries.length - 1]];
  const x = (at: number) => ((at - first.at) / Math.max(last.at - first.at, 1)) * 100;
  const y = (score: number) => 100 - ((score - low) / (high - low)) * 100;
  const points = entries.map((e) => ({ e, x: x(e.at), y: y(rankScore(e)) }));

  return (
    <figure className={styles.curve}>
      <div className={styles.plot}>
        {bands.map((band) => (
          <span
            key={band.tier}
            className={styles.band}
            data-rank={band.tier.toLowerCase()}
            style={{ top: `${y(band.to)}%`, height: `${y(band.from) - y(band.to)}%` }}
          >
            {t(`ranks.${band.tier}`)}
          </span>
        ))}
        <div className={styles.area}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} />
          </svg>
          {points.map((p) => (
            <span key={p.e.at} className={styles.point} style={{ left: `${p.x}%`, top: `${p.y}%` }} data-side={p.x > 50 ? 'left' : undefined}>
              <span className={styles.tip}>
                {name(p.e)}
                <span>{day(p.e.at)}</span>
              </span>
            </span>
          ))}
        </div>
      </div>
      <figcaption>{t('rankCurve', { from: day(first.at), to: day(last.at), start: name(first), end: name(last) })}</figcaption>
    </figure>
  );
}
