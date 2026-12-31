'use client';

import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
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
  type AugmentTier,
  type Encounter,
  type OpeningsData,
  type Seen,
} from '@/lib/openings';
import { remember } from '@/lib/remember';
import styles from './Augments.module.css';
import { RankMark } from './RankMark';

const TOP = 5;

/**
 * Les trois augments : un rang par ligne, une manche par colonne, une case d'autant plus claire que sa chance est
 * grande. On touche celui qu'on a eu, et les autres manches vont vers ce qui reste possible.
 */
export function Augments({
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
  const turn = (round: number, rank: AugmentTier | null) => seen.map((old, i) => (i === round ? rank : old));
  /** Un rang touché par erreur se corrige d'un appui : on ne ferme que ce que les autres manches interdisent. */
  const canBe = (round: number, rank: AugmentTier) => forced?.[round] !== rank && tierOdds(series, turn(round, null))[round][rank] > 0;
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

      <div className={styles.odds}>
        <ul aria-label={t('ranksLabel')}>
          {AUGMENT_TIERS.map((rank) => (
            <li key={rank}>
              <Link href="/stats/augments" onClick={() => remember('stats-augment-rang', rank)}>
                <span aria-hidden="true">
                  <RankMark rank={rank} />
                </span>
                {t(`ranks.${rank}`)} <small>{t('rankCount', { count: data.counts[rank] })}</small>
              </Link>
            </li>
          ))}
        </ul>
        {odds.map((column, i) => (
          <div key={ROUNDS[i]} role="group" aria-label={t('round', { round: ROUNDS[i] })}>
            <span aria-hidden="true">{ROUNDS[i]}</span>
            {AUGMENT_TIERS.map((rank) => {
              const mine = seen[i] === rank;
              const share = n.percent(column[rank]);
              return (
                <button
                  key={rank}
                  type="button"
                  aria-pressed={mine}
                  disabled={!mine && !canBe(i, rank)}
                  data-none={column[rank] === 0 || undefined}
                  style={{ '--h': column[rank] } as CSSProperties}
                  onClick={() => onSeen(turn(i, mine ? null : rank))}
                >
                  <span className="sr-only">{mine ? t('seenSaid', { rank: t(`ranks.${rank}`) }) : t('rankSaid', { rank: t(`ranks.${rank}`), share })}</span>
                  <span aria-hidden="true">
                    {mine ? (
                      <>
                        <Icon name="check" small /> {t('seen')}
                      </>
                    ) : (
                      share
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <p className={styles.ahead} aria-live="polite">
        <b>{n.percent(prismaticAhead(series, seen))}</b> {t('ahead')}
      </p>

      <h3>{t('seriesTitle')}</h3>
      {rows(left.slice(0, TOP))}
      {left.length > TOP ? (
        <details className={styles.rest}>
          <summary>{t('seriesRest', { count: left.length - TOP })}</summary>
          {rows(left.slice(TOP))}
        </details>
      ) : null}
    </section>
  );
}
