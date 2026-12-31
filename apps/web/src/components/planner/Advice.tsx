import { useLocale, useTranslations } from 'next-intl';
import { Avg } from '@/components/stage/Avg';
import { Line, Lines } from '@/components/stage/Lines';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { Plan } from './use-plan';
import styles from './Advice.module.css';

/** Champions proposés : deux rangées de trois, sans défilement. */
const SHOWN = 6;

/** Ce que ce plateau est en train de devenir, et le champion à y ajouter. */
export function Advice({ plan: { near, wanted, next, index }, onAdd }: { plan: Plan; onAdd: (id: string) => void }) {
  const t = useTranslations('planner');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  return (
    <>
      <section aria-labelledby="proche">
        <h2 id="proche">{t('near')}</h2>
        {near ? (
          <Lines>
            <Line
              icon={<Portrait unit={index.units.get(near.carry)!} named={false} tip={false} />}
              name={
                <Link href={`/meta/${near.id}`} className={styles.comp}>
                  {near.lead} {near.trait}
                </Link>
              }
              detail={tu('tier', { tier: near.tier })}
              value={<Avg value={near.avg} />}
              margin={tu('avg')}
            />
          </Lines>
        ) : (
          <p className={styles.quiet}>{wanted > 0 ? t('nearSoon', { count: wanted }) : t('nearNone')}</p>
        )}
      </section>
      {next.length ? (
        <section aria-labelledby="ensuite" className={styles.next}>
          <h2 id="ensuite">{t('nextTitle')}</h2>
          <ul>
            {next.slice(0, SHOWN).map(({ id, gains, freq }) => (
              <li key={id}>
                <button type="button" onClick={() => onAdd(id)}>
                  <Portrait unit={index.units.get(id)!} named={false} />
                  <span>
                    <span className="sr-only">{t('add')} </span>
                    <b>{index.units.get(id)!.name}</b>
                    {freq !== null ? <small>{t('share', { share: n.percent(freq) })}</small> : null}
                    {gains.map((g) => (
                      <small key={g.trait}>
                        <TraitMark trait={index.traits.get(g.trait)!} style={g.style} tip={false} named={false} />
                        {t('gain', { trait: index.traits.get(g.trait)!.name, units: g.minUnits })}
                      </small>
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
