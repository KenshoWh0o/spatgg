import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { playerHref } from '@/lib/players/address';
import type { MatchView, Review } from '@/lib/players/match';
import { BoardStrip, TraitStrip } from './BoardStrip';
import styles from './MatchDetail.module.css';

type Level = 2 | 4;
/** Titres d'une partie dépliée : h2 à h4 sur sa page, h4 à h6 dans la liste d'un profil. */
const headings = (level: Level) =>
  level === 2 ? ({ Title: 'h2', Name: 'h3', Label: 'h4' } as const) : ({ Title: 'h4', Name: 'h5', Label: 'h6' } as const);

function ReviewPart({ review, level: rank }: { review: Review; level: Level }) {
  const t = useTranslations('match');
  const n = numbers(useLocale());
  const { comp, contested, level } = review;
  const { Title, Name, Label } = headings(rank);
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

  return (
    <section className={styles.review}>
      <Title>{t('reviewTitle')}</Title>
      <dl className={styles.facts}>
        <div>
          <dt>
            <TierMark tier={comp.tier} size="sm" />
            <Link href={`/meta/${comp.id}`} prefetch={false}>
              {comp.lead} <span>{comp.trait}</span>
            </Link>
          </dt>
          <dd>{t('comp', { avg: n.place(comp.avg) })}</dd>
        </div>
        <div>
          <dt>{t('contestedTitle')}</dt>
          <dd>{contestedText()}</dd>
        </div>
        <div>
          <dt>{t('levelTitle', { level: level.mine })}</dt>
          <dd>{levelText()}</dd>
        </div>
      </dl>
      <ul className={styles.carriers}>
        {review.carriers.map((carrier) => (
          <li key={carrier.unit.id}>
            <Portrait unit={carrier.unit} size="lg" stars={carrier.stars} named={false} />
            <div className={styles.carrier}>
              <Name>{carrier.unit.name}</Name>
              {carrier.starAvg !== null ? (
                <p>
                  {carrier.upgrade
                    ? t('starsUp', {
                        avg: n.place(carrier.starAvg),
                        stars: carrier.stars,
                        next: n.place(carrier.upgrade.avg),
                        more: carrier.upgrade.stars,
                      })
                    : t('stars', { avg: n.place(carrier.starAvg), stars: carrier.stars })}
                </p>
              ) : null}
              <div className={styles.items}>
                <div>
                  <Label>{t('mine')}</Label>
                  {carrier.items.length ? (
                    <ul>
                      {carrier.items.map(({ item, fits }, i) => (
                        <li key={`${item.id}-${i}`} data-fits={fits}>
                          <ItemIcon item={item} />
                          <Icon name={fits ? 'check' : 'minus'} small />
                          <span className="sr-only">{t(fits ? 'fits' : 'misfit')}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>{t('noItems')}</p>
                  )}
                </div>
                {carrier.best.length ? (
                  <div>
                    <Label>{t('best')}</Label>
                    <ul>
                      {carrier.best.map((item, i) => (
                        <li key={`${item.id}-${i}`}>
                          <ItemIcon item={item} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          </li>
        ))}
        {review.missing.length ? (
          <li className={styles.missing}>
            <div>
              <Name>{t('missing')}</Name>
              <ul>
                {review.missing.map(({ unit, freq }) => (
                  <li key={unit.id}>
                    <Portrait unit={unit} size="sm" named={false} />
                    <span>
                      {unit.name}
                      <span>{t('missingText', { share: n.percent(freq) })}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ) : null}
      </ul>
      <p className={styles.note}>{t('reviewNote')}</p>
    </section>
  );
}

/** Une partie dépliée : la relecture du plateau du joueur, puis les huit plateaux du lobby. */
export function MatchDetail({ view, level = 4 }: { view: MatchView; level?: Level }) {
  const t = useTranslations('match');
  const tu = useTranslations('ui');
  const tp = useTranslations('player');
  const { Title } = headings(level);
  return (
    <div className={styles.detail}>
      {view.review ? (
        <ReviewPart review={view.review} level={level} />
      ) : view.lines.some((line) => line.mine) ? (
        <p className={styles.note}>{t('noReview')}</p>
      ) : null}
      <section className={styles.lobby}>
        <Title>{t('lobbyTitle')}</Title>
        <ol>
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
                  {line.comp ? `${line.comp.lead} ${line.comp.trait ?? ''}` : tp('noComp')}
                  <span>
                    {tu('level', { level: line.level })}, {line.round}
                  </span>
                </span>
              </div>
              <Link
                href={line.planner}
                prefetch={false}
                className={`${controls.button} ${controls.quiet} ${controls.square} ${styles.open}`}
                aria-label={t('openBoard', { place: line.place })}
                title={t('open')}
              >
                <Icon name="planner" />
              </Link>
              <div className={styles.units}>
                <BoardStrip units={line.units} />
              </div>
              <div className={styles.traits}>
                <TraitStrip traits={line.traits} max={8} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
