import { useTranslations } from 'next-intl';
import { useSwitch } from '@/components/comp/Light';
import { TraitMark } from '@/components/stage/TraitMark';
import type { TraitState } from '@/lib/planner';
import styles from './TraitList.module.css';

/** Paliers écrits à côté du nom : K/DA en a sept, on montre ceux d'autour. */
const STEPS = 4;
const around = (total: number, active: number) => Math.max(0, Math.min(active, total - STEPS));

/** Passer sur un trait éclaire ses unités ; le garder ne laisse que ses champions dans la liste d'à côté. */
function Trait({ trait: { trait, count, active, style } }: { trait: TraitState }) {
  const t = useTranslations('planner');
  const press = useSwitch({ kind: 'trait', key: trait.id });
  const next = trait.tiers[active + 1]?.minUnits;
  const reached = trait.tiers[active]?.minUnits;
  return (
    <li>
      <button type="button" className={styles.trait} data-idle={active < 0 || undefined} data-tip={`trait:${trait.id}`} {...press}>
        <span className="sr-only">{t('traitButton', { name: trait.name, count, reached: reached ?? 0, next: next ?? 0 })}</span>
        <span className={styles.mark} aria-hidden="true">
          <TraitMark trait={trait} style={style} size="lg" tip={false} named={false} />
        </span>
        <b aria-hidden="true">{count}</b>
        <span className={styles.name} aria-hidden="true">
          {trait.name}
        </span>
        {trait.unique ? null : (
          <span className={styles.steps} aria-hidden="true">
            {trait.tiers.slice(around(trait.tiers.length, active)).slice(0, STEPS).map((tier) => (
              <span key={tier.minUnits} data-on={tier.minUnits === reached || undefined}>
                {tier.minUnits}
              </span>
            ))}
          </span>
        )}
      </button>
    </li>
  );
}

/**
 * Les traits du plateau, dans l'ordre du jeu : allumés d'abord, puis ceux qui attendent. À côté du plateau, leurs noms et
 * leurs paliers ; au-dessous, quand la place manque, une ligne de signes.
 */
export function TraitList({ traits }: { traits: TraitState[] }) {
  const t = useTranslations('planner');
  if (!traits.length) return <p className={styles.none}>{t('noTraits')}</p>;
  return (
    <ul className={styles.traits} aria-label={t('traitsLabel')}>
      {traits.map((state) => (
        <Trait key={state.trait.id} trait={state} />
      ))}
    </ul>
  );
}
