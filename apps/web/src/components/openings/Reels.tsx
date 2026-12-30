'use client';

import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Led } from '@/components/stage/Led';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import {
  AUGMENT_TIERS,
  forcedSeries,
  prismaticAhead,
  ROUNDS,
  seriesLeft,
  tierOdds,
  type Encounter,
  type OpeningsData,
  type Seen,
} from '@/lib/openings';
import { remember } from '@/lib/remember';
import { RankMark } from './RankMark';
import styles from './Reels.module.css';

const TOP = 5;

/**
 * Les trois augments, comme trois colonnes de l'écran de scène : chaque rang y prend la place de sa chance. On
 * touche celui qu'on a eu, et les colonnes suivantes glissent vers ce qui reste possible.
 */
export function Reels({
  data,
  encounter,
  seen,
  onSeen,
  onClear,
}: {
  data: OpeningsData;
  encounter: Encounter | null;
  seen: Seen;
  onSeen: (seen: Seen) => void;
  onClear: () => void;
}) {
  const t = useTranslations('openings');
  const n = numbers(useLocale());
  const forced = encounter?.forced ?? null;
  const series = forcedSeries(data.series, forced);
  const odds = tierOdds(series, seen);
  const left = seriesLeft(series, seen);
  const ahead = prismaticAhead(series, seen);
  const partly = forced?.includes(null);
  const rows = (list: typeof left) => (
    <ol className={styles.series}>
      {list.map(({ tiers, chance }) => (
        <li key={tiers.join()}>
          {tiers.map((rank, i) => (
            <RankMark key={i} rank={rank} />
          ))}
          <i style={{ '--h': chance / left[0].chance } as CSSProperties} aria-hidden="true" />
          <b>{n.percent(chance)}</b>
        </li>
      ))}
    </ol>
  );

  return (
    <section id="augments" className={styles.panel} aria-labelledby="augments-titre">
      <header>
        <h2 id="augments-titre">{t('augmentsTitle')}</h2>
        {encounter || seen.some(Boolean) ? (
          <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={onClear}>
            {t('reset')}
          </button>
        ) : null}
        <p>{encounter ? t('forcedBy', { name: encounter.name }) : t('augmentsText')}</p>
      </header>

      <div className={styles.reels}>
        {odds.map((column, i) => (
          <div key={ROUNDS[i]} role="group" aria-label={t('round', { round: ROUNDS[i] })} className={styles.reel}>
            <span className={styles.round} aria-hidden="true">
              {ROUNDS[i]}
            </span>
            <div>
              {AUGMENT_TIERS.map((rank) => {
                const share = column[rank];
                const imposed = forced?.[i] === rank;
                const mine = seen[i] === rank;
                return (
                  <button
                    key={rank}
                    type="button"
                    data-rank={rank}
                    data-gone={share === 0 || undefined}
                    aria-pressed={mine}
                    disabled={imposed || share === 0}
                    style={{ '--h': share } as CSSProperties}
                    onClick={() => onSeen(seen.map((old, k) => (k === i ? (mine ? null : rank) : old)))}
                  >
                    <span className="sr-only">
                      {mine ? t('seenSaid', { rank: t(`ranks.${rank}`) }) : t('rankSaid', { rank: t(`ranks.${rank}`), share: n.percent(share) })}
                    </span>
                    <b aria-hidden="true">{mine ? <Icon name="check" /> : n.percent(share)}</b>
                    <span aria-hidden="true">{t(`ranks.${rank}`)}</span>
                    {mine || imposed ? <span aria-hidden="true">{mine ? t('seen') : t('imposed')}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className={styles.ahead} aria-live="polite">
        <Led>{n.percent(ahead)}</Led> <span>{t('ahead')}</span>
      </p>

      <h3>{t('seriesTitle')}</h3>
      {rows(left.slice(0, TOP))}
      {left.length > TOP ? (
        <details className={styles.rest}>
          <summary>{t('seriesRest', { count: left.length - TOP })}</summary>
          {rows(left.slice(TOP))}
        </details>
      ) : null}

      <h3>{t('libraryTitle')}</h3>
      <ul className={styles.library}>
        {[...AUGMENT_TIERS].reverse().map((rank) => (
          <li key={rank}>
            <Link href="/stats/augments" onClick={() => remember('stats-augment-rang', rank)}>
              <RankMark rank={rank} />
              {t(`library.${rank}`, { count: data.counts[rank] })}
            </Link>
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        {t('oddsNote')} {partly ? t('assume') : null}
      </p>
    </section>
  );
}

