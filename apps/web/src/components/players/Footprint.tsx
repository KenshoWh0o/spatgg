import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import type { AxisView, ProfileView } from '@/lib/players/profile';
import styles from './Footprint.module.css';
import { GradeMark } from './GradeMark';
import { Hexagon } from './Hexagon';

/** « Plus que 100 % des joueurs » ne veut rien dire : la place parmi les autres va de 1 à 99 %. */
const among = (share: number) => Math.min(Math.max(Math.round(share * 100), 1), 99) / 100;

/**
 * Le style de jeu en six notes : la forme se reconnaît d'un coup d'œil, la liste dit chaque note et le fait qu'elle
 * résume. Sous le nombre de parties qu'il faut, les faits seuls.
 */
export function Footprint({ axes, facts }: { axes: AxisView[]; facts: ProfileView['facts'] }) {
  const t = useTranslations('player');
  const n = numbers(useLocale());
  /** Un nombre moyen d'unités : le chiffre écrit, et sa valeur pour l'accord. */
  const units = (count: number) => ({ count: n.short(count), n: count });

  const fact = ({ axis, value }: AxisView) => {
    if (value === null) return t('axisNone');
    if (axis === 'late') return t('axisFacts.late', { level: n.short(facts.level), ...units(facts.highCost) });
    if (axis === 'variety') return t('axisFacts.variety', { comps: facts.comps, n: facts.n });
    if (axis === 'reroll') return t('axisFacts.reroll', units(facts.threeStars));
    return t(`axisFacts.${axis}`, { value: n.percent(value) });
  };

  return (
    <div className={styles.footprint}>
      {axes.some((axis) => axis.share !== null) ? <Hexagon shapes={[axes]} /> : null}
      <ul className={styles.list}>
        {axes.map((axis) => (
          <li key={axis.axis}>
            {axis.grade && axis.share !== null ? (
              <GradeMark grade={axis.grade} tip={t('axisShare', { share: n.percent(among(axis.share)) })} />
            ) : null}
            <strong>{t(`axes.${axis.axis}`)}</strong>
            <span className={styles.fact}>{fact(axis)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
