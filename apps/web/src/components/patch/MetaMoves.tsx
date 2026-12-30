import { useLocale, useTranslations } from 'next-intl';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { CompShift, Shift, UnitShift } from '@/lib/patch-view';
import styles from './MetaMoves.module.css';

/** Avant et après, en gris si l'écart tient dans la marge d'erreur. */
export function Move({ from, to, way, label }: { from: string; to: string; way: 'up' | 'down' | null; label: string }) {
  const t = useTranslations('patchPage.moves');
  return (
    <span className={styles.move} data-way={way ?? undefined} title={way ? undefined : t('steady')}>
      <span className="sr-only">
        {label}, {t('from')}{' '}
      </span>
      <s>{from}</s> <span className="sr-only">{t('to')} </span>
      <b>{to}</b>
      {way ? null : <span className="sr-only"> ({t('steady')})</span>}
    </span>
  );
}

export const placeWay = ({ place }: Shift) => (place === 'steady' ? null : place);
export const pickWay = ({ pick, sure }: Shift) => (sure ? (pick[1] > pick[0] ? 'up' : 'down') : null);

/** Les compos dont la popularité a vraiment bougé : un trait va de la part d'avant à celle d'après. */
export function CompMoves({ up, down }: { up: CompShift[]; down: CompShift[] }) {
  const t = useTranslations('patchPage.moves');
  const n = numbers(useLocale());
  // Les deux listes partagent la même échelle : leurs traits se comparent.
  const scale = Math.max(...[...up, ...down].flatMap((comp) => comp.pick));
  const share = (value: number) => `${((100 * value) / scale).toFixed(1)}%`;
  return (
    <div className={styles.lists}>
      {(
        [
          ['up', up],
          ['down', down],
        ] as const
      ).map(([way, list]) =>
        list.length ? (
          <section key={way} aria-labelledby={`compos-${way}`}>
            <h3 id={`compos-${way}`} className={styles.title} data-way={way}>
              {t(way)}
            </h3>
            <ul className={styles.comps}>
              {list.map((comp) => (
                <li key={comp.id}>
                  <Link href={`/meta/${comp.id}#patch`} prefetch={false}>
                    <Portrait unit={comp.carry} named={false} tip={false} />
                    <span className={styles.name}>
                      <span>
                        {comp.names.lead} <span>{comp.names.trait}</span>
                      </span>
                      <TierMark tier={comp.tier} size="sm" />
                    </span>
                    <span
                      className={styles.range}
                      data-way={way}
                      style={{ ['--from' as string]: share(comp.pick[0]), ['--to' as string]: share(comp.pick[1]) }}
                      aria-hidden="true"
                    />
                    <Move from={n.percent(comp.pick[0])} to={n.percent(comp.pick[1])} way={way} label={t('play')} />
                    <span className={styles.place}>
                      <span aria-hidden="true">{t('place')}</span>
                      <Move from={n.place(comp.avg[0])} to={n.place(comp.avg[1])} way={placeWay(comp)} label={t('place')} />
                    </span>
                    {comp.touches.up || comp.touches.down ? (
                      <span className={styles.touches}>
                        {(['up', 'down'] as const).map((side) =>
                          comp.touches[side] ? (
                            <span key={side} data-way={side}>
                              <span aria-hidden="true">{comp.touches[side]}</span>
                              <span className="sr-only">{t(side === 'up' ? 'touchesUp' : 'touchesDown', { count: comp.touches[side] })}</span>
                            </span>
                          ) : null,
                        )}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}

/** Les champions qui ont gagné ou perdu le plus de présence, et si le patch y est pour quelque chose. */
export function UnitMoves({ up, down }: { up: UnitShift[]; down: UnitShift[] }) {
  const t = useTranslations('patchPage');
  const n = numbers(useLocale());
  return (
    <div className={styles.units}>
      {([up, down] as const).map((list, i) => (
        <ul key={i} data-way={i ? 'down' : 'up'}>
          {list.map(({ unit, pick, touched }) => {
            const points = Math.round((pick[1] - pick[0]) * 1000) / 10;
            return (
              <li key={unit.id}>
                <Portrait unit={unit} size="lg" />
                <b>
                  {points > 0 ? '+' : '−'}
                  {n.short(Math.abs(points))}
                </b>
                {touched ? (
                  <span className={styles.touched} data-way={touched}>
                    <span className="sr-only">{t(`ways.${touched}`)}</span>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
