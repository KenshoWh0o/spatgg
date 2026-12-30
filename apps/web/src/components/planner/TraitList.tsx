import { useTranslations } from 'next-intl';
import { TraitMark } from '@/components/stage/TraitMark';
import type { TraitState } from '@/lib/planner';
import styles from './TraitList.module.css';

/** Paliers écrits à côté du nom : K/DA en a sept, on montre ceux d'autour. */
const STEPS = 4;
const around = (total: number, active: number) => Math.max(0, Math.min(active, total - STEPS));

/**
 * Les traits du plateau, comme dans le jeu : allumés d'abord, puis ceux qui attendent. Appuyer sur un trait ne montre
 * plus que ses champions dans le choix d'à côté.
 */
export function TraitList({ traits, shown, onShow }: { traits: TraitState[]; shown: string | null; onShow: (id: string | null) => void }) {
  const t = useTranslations('planner');
  if (!traits.length) return <p className={styles.none}>{t('noTraits')}</p>;
  return (
    <ul className={styles.traits} aria-label={t('traitsLabel')}>
      {traits.map(({ trait, count, active, style }) => {
        const next = trait.tiers[active + 1]?.minUnits;
        const reached = trait.tiers[active]?.minUnits;
        return (
          <li key={trait.id}>
            <button
              type="button"
              className={styles.trait}
              data-idle={active < 0 || undefined}
              aria-pressed={shown === trait.id}
              data-tip={`trait:${trait.id}`}
              onClick={() => onShow(shown === trait.id ? null : trait.id)}
            >
              <span className="sr-only">{t('traitButton', { name: trait.name, count, reached: reached ?? 0, next: next ?? 0 })}</span>
              <span className={styles.mark} aria-hidden="true">
                <TraitMark trait={trait} style={style} count={count} tip={false} named={false} />
              </span>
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
      })}
    </ul>
  );
}
