import { useLocale, useTranslations } from 'next-intl';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { CompShift } from '@/lib/patch-view';
import styles from './CompMoves.module.css';
import { Move, placeWay } from './Move';
import { WaySign } from './WaySign';

/**
 * Les compos dont la popularité a vraiment bougé, avec leur place : plus jouée ne veut pas dire plus forte. `full` : avec
 * leur tier, et combien de leurs éléments le patch a changés.
 */
export function CompMoves({ way, comps, full = false }: { way: 'up' | 'down'; comps: CompShift[]; full?: boolean }) {
  const t = useTranslations('patchPage.moves');
  const n = numbers(useLocale());
  if (!comps.length) return null;
  return (
    <div>
      <h3 className={styles.title}>{t(way)}</h3>
      <ul className={styles.comps} aria-label={t(way)}>
        {comps.map((comp) => (
          <li key={comp.id}>
            <Link href={`/meta/${comp.id}`} prefetch={false}>
              <Portrait unit={comp.carry} named={false} tip={false} />
              <span className={styles.name}>{comp.names.full}</span>
              {full ? (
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
              ) : null}
              <span className={styles.figures}>
                <Move from={n.percent(comp.pick[0])} to={n.percent(comp.pick[1])} way="real" label={t('play')} />
                <Move from={n.place(comp.avg[0])} to={n.place(comp.avg[1])} way={placeWay(comp)} label={t('place')} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
