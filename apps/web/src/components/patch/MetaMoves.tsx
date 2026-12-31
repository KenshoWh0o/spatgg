import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Portrait } from '@/components/stage/Portrait';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { CompShift, UnitShift } from '@/lib/patch-view';
import { unitHref } from '@/lib/slugs';
import { CompMoves } from './CompMoves';
import moves from './CompMoves.module.css';
import styles from './MetaMoves.module.css';
import { WaySign } from './WaySign';

/** Champions montrés de chaque côté. */
const FOLLOWED = 8;

type Sides<T> = { up: T[]; down: T[] };

/** Les champions qui ont gagné ou perdu le plus de présence, et si le patch y est pour quelque chose. */
function Units({ way, units }: { way: 'up' | 'down'; units: UnitShift[] }) {
  const t = useTranslations('patchPage');
  const n = numbers(useLocale());
  if (!units.length) return null;
  return (
    <>
      <h3 className={moves.title}>{t(way === 'up' ? 'moves.unitsUp' : 'moves.unitsDown')}</h3>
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
      <CompMoves way="up" comps={comps.up} full />
      <CompMoves way="down" comps={comps.down} full />
      <Units way="up" units={units.up} />
      <Units way="down" units={units.down} />
      <p>{t('moves.points')}</p>
    </section>
  );
}
