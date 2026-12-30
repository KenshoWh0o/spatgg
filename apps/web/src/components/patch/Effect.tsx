import { useLocale, useTranslations } from 'next-intl';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { TraitMark } from '@/components/stage/TraitMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { PatchRow } from '@/lib/patch-view';
import { Move, pickWay, placeWay } from './MetaMoves';
import styles from './Effect.module.css';

/** Compos montrées ; les autres sont comptées. */
const COMPS = 4;

/**
 * Ce que nos parties ont mesuré avant et après, puis les compos qui jouent l'élément (ou, pour un objet, ses porteurs).
 * `named` : chaque compo sur sa ligne, avec son nom et son tier.
 */
export function Effect({ row, named = false }: { row: PatchRow; named?: boolean }) {
  const t = useTranslations('patchPage.row');
  const n = numbers(useLocale());
  const { shift } = row;
  if (!shift && !row.on && !row.comps.length && !row.holders.length) return null;
  return (
    <div className={styles.effect} data-named={named || undefined}>
      {shift ? (
        <dl>
          <dt>{t('play')}</dt>
          <dd>
            <Move from={n.percent(shift.pick[0])} to={n.percent(shift.pick[1])} way={pickWay(shift)} label={t('play')} />
          </dd>
          <dt>{t('place')}</dt>
          <dd>
            <Move from={n.place(shift.avg[0])} to={n.place(shift.avg[1])} way={placeWay(shift)} label={t('place')} />
          </dd>
        </dl>
      ) : null}
      {row.on && row.pending ? <p className={styles.pending}>{t('pending', { date: row.on })}</p> : null}
      {row.comps.length || row.holders.length ? (
        <div className={styles.linked}>
          <span>{t(row.comps.length ? 'comps' : 'holders')}</span>
          <ul>
            {row.comps.slice(0, COMPS).map((comp) => (
              <li key={comp.id}>
                <Link href={`/meta/${comp.id}#patch`} prefetch={false} title={comp.names.full}>
                  <Portrait unit={comp.carry} size="sm" named={false} tip={false}>
                    {comp.trait ? (
                      <span className={styles.badge}>
                        <TraitMark trait={comp.trait} style={0} named={false} tip={false} />
                      </span>
                    ) : null}
                  </Portrait>
                  {named ? (
                    <>
                      <span className={styles.name}>
                        {comp.names.lead} <span>{comp.names.trait}</span>
                      </span>
                      <TierMark tier={comp.tier} size="sm" />
                    </>
                  ) : (
                    <span className="sr-only">{comp.names.full}</span>
                  )}
                </Link>
              </li>
            ))}
            {row.comps.length > COMPS ? (
              <li className={styles.more}>
                {named ? null : <span aria-hidden="true">+{row.comps.length - COMPS}</span>}
                <span className={named ? undefined : 'sr-only'}>{t('more', { count: row.comps.length - COMPS })}</span>
              </li>
            ) : null}
            {row.comps.length
              ? null
              : row.holders.map((unit) => (
                  <li key={unit.id}>
                    <Portrait unit={unit} size="sm" />
                  </li>
                ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
