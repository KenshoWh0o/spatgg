import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { CompShift, UnitShift } from '@/lib/patch-view';
import { unitHref } from '@/lib/slugs';
import styles from './MetaMoves.module.css';
import { Move, placeWay } from './Move';
import { WaySign } from './WaySign';

/** Champions montrés de chaque côté. */
const FOLLOWED = 8;

type Sides<T> = { up: T[]; down: T[] };

/** Les compos dont la popularité a vraiment bougé, avec leur place : plus jouée ne veut pas dire plus forte. */
function Comps({ way, comps }: { way: 'up' | 'down'; comps: CompShift[] }) {
  const t = useTranslations('patchPage.moves');
  const n = numbers(useLocale());
  if (!comps.length) return null;
  return (
    <>
      <h3>{t(way)}</h3>
      <ul className={styles.comps}>
        {comps.map((comp) => (
          <li key={comp.id}>
            <Link href={`/meta/${comp.id}`} prefetch={false}>
              <Portrait unit={comp.carry} named={false} tip={false} />
              <span className={styles.name}>{comp.names.full}</span>
              <span className={styles.under}>
                <TierMark tier={comp.tier} />
                {(['up', 'down'] as const).map((side) =>
                  comp.touches[side] ? (
                    <span key={side} className={styles.touches} data-tip={`text:${t(side === 'up' ? 'touchesUp' : 'touchesDown', { count: comp.touches[side] })}`}>
                      <WaySign way={side} />
                      <span aria-hidden="true">{comp.touches[side]}</span>
                      <span className="sr-only">{t(side === 'up' ? 'touchesUp' : 'touchesDown', { count: comp.touches[side] })}</span>
                    </span>
                  ) : null,
                )}
              </span>
              <span className={styles.figures}>
                <Move from={n.percent(comp.pick[0])} to={n.percent(comp.pick[1])} way="real" label={t('play')} />
                <Move from={n.place(comp.avg[0])} to={n.place(comp.avg[1])} way={placeWay(comp)} label={t('place')} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Les champions qui ont gagné ou perdu le plus de présence, et si le patch y est pour quelque chose. */
function Units({ way, units }: { way: 'up' | 'down'; units: UnitShift[] }) {
  const t = useTranslations('patchPage');
  const n = numbers(useLocale());
  if (!units.length) return null;
  return (
    <>
      <h3>{t(way === 'up' ? 'moves.unitsUp' : 'moves.unitsDown')}</h3>
      <ul className={styles.units}>
        {units.slice(0, FOLLOWED).map(({ unit, pick, touched }) => {
          const points = Math.round((pick[1] - pick[0]) * 1000) / 10;
          return (
            <li key={unit.id}>
              <Link href={unitHref(unit.id)} prefetch={false}>
                <Portrait unit={unit} size="sm" />
                <b>
                  {points > 0 ? '+' : '−'}
                  {n.short(Math.abs(points))}
                </b>
                {touched ? (
                  <span className={styles.touched}>
                    <WaySign way={touched} text={t(`ways.${touched}`)} />
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * Ce que la méta a fait du patch : les compos et les champions qu'on joue plus, ceux qu'on joue moins. `children` : la
 * date et le mot de Riot, que le téléphone range ici.
 */
export function MetaMoves({
  comps,
  units,
  dates,
  children,
}: {
  comps: Sides<CompShift>;
  units: Sides<UnitShift>;
  dates: { before: string; after: string };
  children: ReactNode;
}) {
  const t = useTranslations('patchPage');
  return (
    <section className={styles.meta} aria-labelledby="meta-titre">
      <h2 id="meta-titre">{t('sections.meta')}</h2>
      <p className={styles.riot}>{children}</p>
      <p>{t('moves.text', dates)}</p>
      <Comps way="up" comps={comps.up} />
      <Comps way="down" comps={comps.down} />
      <Units way="up" units={units.up} />
      <Units way="down" units={units.down} />
      <p>{t('moves.points')}</p>
    </section>
  );
}
