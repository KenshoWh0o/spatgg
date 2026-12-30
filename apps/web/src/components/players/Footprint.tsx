import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import { gradeTone } from '@/lib/perf';
import type { AxisView, ProfileView } from '@/lib/players/profile';
import styles from './Footprint.module.css';
import { Hexagon } from './Hexagon';

/** « Plus que 100 % des joueurs » ne veut rien dire : la place parmi les autres va de 1 à 99 %. */
const among = (share: number) => Math.min(Math.max(Math.round(share * 100), 1), 99) / 100;

/**
 * L'empreinte de jeu : six axes sur un hexagone de LED, puis chaque note avec le fait qu'elle résume. La forme se
 * reconnaît d'un coup d'œil, la liste dit ce qu'elle vaut.
 */
export function Footprint({ axes, facts }: { axes: AxisView[]; facts: ProfileView['facts'] }) {
  const t = useTranslations('player');
  const n = numbers(useLocale());
  const graded = axes.some((axis) => axis.share !== null);

  const fact = ({ axis, value }: AxisView) => {
    if (value === null) return t('axisNone');
    if (axis === 'late') return t('axisFacts.late', { level: n.short(facts.level), count: n.short(facts.highCost) });
    if (axis === 'variety') return t('axisFacts.variety', { comps: facts.comps, n: facts.n });
    if (axis === 'reroll') return t('axisFacts.reroll', { count: n.short(facts.threeStars) });
    return t(`axisFacts.${axis}`, { value: n.percent(value) });
  };

  return (
    <div className={styles.footprint}>
      {graded ? <Hexagon shapes={[axes]} grades /> : null}
      <ul className={styles.list}>
        {axes.map((axis) => (
          <li key={axis.axis}>
            {axis.grade ? (
              <span className={styles.grade} data-tone={gradeTone(axis.grade)}>
                {axis.grade}
              </span>
            ) : null}
            <span className={styles.text}>
              <strong>{t(`axes.${axis.axis}`)}</strong>
              <span>{fact(axis)}</span>
            </span>
            {axis.share !== null ? <span className={styles.share}>{t('axisShare', { share: n.percent(among(axis.share)) })}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
