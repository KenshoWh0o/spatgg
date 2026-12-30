import { useLocale, useTranslations } from 'next-intl';
import { Avg } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { TraitMark } from '@/components/stage/TraitMark';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import type { PlannerComp, PlannerIndex, Suggestion } from '@/lib/planner';
import styles from './Advice.module.css';

/** Champions proposés : une grille de deux ou trois colonnes, sans défilement. */
const SHOWN = 6;

/** Ce que ce plateau est en train de devenir, et le champion à y ajouter. */
export function Advice({
  comp,
  wanted,
  next,
  index,
  onAdd,
}: {
  comp: PlannerComp | null;
  /** Champions encore nécessaires pour nommer une compo. */
  wanted: number;
  next: Suggestion[];
  index: PlannerIndex;
  onAdd: (id: string) => void;
}) {
  const t = useTranslations('planner');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const list = next.slice(0, SHOWN);

  return (
    <div className={styles.advice}>
      <section className={styles.near} aria-labelledby="proche">
        <h2 id="proche">{t('near')}</h2>
        {comp ? (
          <Link href={`/meta/${comp.id}`} className={styles.comp}>
            <TierMark tier={comp.tier} size="sm" />
            <Portrait unit={index.units.get(comp.carry)!} size="sm" named={false} tip={false} />
            <span className={styles.name}>
              {comp.lead} <span>{comp.trait}</span>
            </span>
            <span className={styles.figure}>
              <Avg value={comp.avg} /> <span>{tu('avg')}</span>
            </span>
          </Link>
        ) : (
          <p className={styles.quiet}>{wanted > 0 ? t('nearSoon', { count: wanted }) : t('nearNone')}</p>
        )}
      </section>
      {list.length ? (
        <section className={styles.next} aria-labelledby="ensuite">
          <h2 id="ensuite">{t('nextTitle')}</h2>
          <ul>
            {list.map(({ id, gains, freq }) => {
              const champion = index.units.get(id)!;
              return (
                <li key={id}>
                  <button type="button" className={styles.gain} onClick={() => onAdd(id)}>
                    <Portrait unit={champion} named={false} />
                    <span className={styles.who}>
                      <span className="sr-only">{t('add')} </span>
                      <span>{champion.name}</span>
                      <span className={styles.gains}>
                        {freq !== null ? <span>{t('share', { share: n.percent(freq) })}</span> : null}
                        {gains.map((g) => (
                          <span key={g.trait}>
                            <TraitMark trait={index.traits.get(g.trait)!} style={g.style} tip={false} named={false} />
                            {t('gain', { trait: index.traits.get(g.trait)!.name, units: g.minUnits })}
                          </span>
                        ))}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
