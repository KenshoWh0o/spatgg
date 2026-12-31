import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { playerHref } from '@/lib/players/address';
import type { MatchView, Review } from '@/lib/players/match';
import { BoardStrip, TraitStrip } from './BoardStrip';
import styles from './MatchDetail.module.css';

type Level = 2 | 4;
/** Titres d'une partie dépliée : h2 et h3 sur sa page, h4 et h5 dans la liste d'un profil. */
const headings = (level: Level) => (level === 2 ? ({ Title: 'h2', Name: 'h3' } as const) : ({ Title: 'h4', Name: 'h5' } as const));

function ReviewPart({ review, level: rank }: { review: Review; level: Level }) {
  const t = useTranslations('match');
  const n = numbers(useLocale());
  const { comp, contested, level } = review;
  const { Title, Name } = headings(rank);
  const contestedText = () => {
    if (contested.avg === null) return t('contestedPlain', { players: contested.players });
    if (contested.players === 1) return t('alone', { avg: n.place(contested.avg) });
    return contested.alone === null
      ? t('contestedPlain', { players: contested.players })
      : t('contested', { players: contested.players, avg: n.place(contested.avg), alone: n.place(contested.alone) });
  };
  const levelText = () => {
    if (level.avg === null) return t('levelNone');
    return level.next
      ? t('levelNext', { avg: n.place(level.avg), next: n.place(level.next.avg), level: level.next.level })
      : t('level', { avg: n.place(level.avg) });
  };
  const fact = (key: string, name: ReactNode, text: string) => (
    <div key={key}>
      <dt>{name}</dt>
      <dd>{text}</dd>
    </div>
  );

  return (
    <section className={styles.review}>
      <Title>{t('reviewTitle')}</Title>
      <dl className={styles.facts}>
        {fact(
          'comp',
          <>
            <TierMark tier={comp.tier} />
            <Link href={`/meta/${comp.id}`} prefetch={false}>
              {comp.lead} {comp.trait}
            </Link>
          </>,
          t('comp', { avg: n.place(comp.avg) }),
        )}
        {fact('contested', t('contestedTitle'), contestedText())}
        {fact('level', t('levelTitle', { level: level.mine }), levelText())}
      </dl>
      {review.carriers.length ? (
        <table className={styles.carriers}>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">{t('carrier')}</span>
              </th>
              <th scope="col">{t('mine')}</th>
              <th scope="col">{t('best')}</th>
            </tr>
          </thead>
          <tbody>
            {review.carriers.map((carrier) => (
              <tr key={carrier.unit.id}>
                <th scope="row">
                  <Portrait unit={carrier.unit} stars={carrier.stars} named={false} />
                  <span>
                    <strong>{carrier.unit.name}</strong>
                    {carrier.starAvg !== null ? (
                      <span className={styles.stars}>
                        {carrier.upgrade
                          ? t('starsUp', {
                              avg: n.place(carrier.starAvg),
                              stars: carrier.stars,
                              next: n.place(carrier.upgrade.avg),
                              more: carrier.upgrade.stars,
                            })
                          : t('stars', { avg: n.place(carrier.starAvg), stars: carrier.stars })}
                      </span>
                    ) : null}
                  </span>
                </th>
                <td>
                  {carrier.items.length ? (
                    <ul>
                      {carrier.items.map(({ item, fits }, i) => (
                        <li key={`${item.id}-${i}`} data-fits={fits}>
                          <ItemIcon item={item} size="sm" />
                          <Icon name={fits ? 'check' : 'minus'} small />
                          <span className="sr-only">{t(fits ? 'fits' : 'misfit')}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    t('noItems')
                  )}
                </td>
                <td>
                  <ul>
                    {carrier.best.map((item, i) => (
                      <li key={`${item.id}-${i}`}>
                        <ItemIcon item={item} size="sm" />
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {review.missing.length ? (
        <div className={styles.missing}>
          <Name>{t('missing')}</Name>
          <ul>
            {review.missing.map(({ unit, freq }) => (
              <li key={unit.id}>
                <Portrait unit={unit} size="sm" named={false} />
                <span>
                  <strong>{unit.name}</strong> {t('missingText', { share: n.percent(freq) })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className={styles.note}>{t('reviewNote')}</p>
    </section>
  );
}

/**
 * Une partie dépliée : la relecture du plateau du joueur, puis les huit plateaux de la partie. Au téléphone, elle
 * commence par son plateau entier : la ligne du profil n'en montre que trois unités.
 */
export function MatchDetail({ view, level = 4 }: { view: MatchView; level?: Level }) {
  const t = useTranslations('match');
  const tu = useTranslations('ui');
  const tp = useTranslations('player');
  const { Title } = headings(level);
  const mine = view.lines.find((line) => line.mine);
  return (
    <div className={styles.detail}>
      <div className={styles.cols}>
        {mine ? (
          <div role="group" aria-label={t('board')} className={styles.board}>
            <BoardStrip units={mine.units} />
            <TraitStrip traits={mine.traits} max={8} />
          </div>
        ) : null}
        {view.review ? <ReviewPart review={view.review} level={level} /> : mine ? <p className={styles.note}>{t('noReview')}</p> : null}
        <section className={styles.lobby}>
          <Title>{t('lobbyTitle')}</Title>
          <ol data-lobby="">
            {view.lines.map((line) => (
              <li key={line.place} data-mine={line.mine || undefined}>
                <PlaceTile place={line.place} label={tu('place', { place: line.place })} />
                <div className={styles.who}>
                  {line.name && line.tag ? (
                    <Link href={playerHref({ name: line.name, tag: line.tag })} prefetch={false}>
                      {line.name}
                      <span>#{line.tag}</span>
                    </Link>
                  ) : (
                    <span>{t('anonymous')}</span>
                  )}
                  <span className={styles.comp}>
                    {line.comp ? `${line.comp.lead} ${line.comp.trait ?? ''}`.trim() : tp('noComp')}, {t('short', { level: line.level, round: line.round })}
                  </span>
                </div>
                <BoardStrip units={line.units} />
                <TraitStrip traits={line.traits} max={8} />
                <Link href={line.planner} prefetch={false} className={styles.open} data-tip={`text:${t('open')}`}>
                  <Icon name="planner" />
                  <span className="sr-only">{t('openBoard', { place: line.place })}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
