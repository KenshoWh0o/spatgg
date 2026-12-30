import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import { gradeTone } from '@/lib/perf';
import type { AxisView, ProfileView } from '@/lib/players/profile';
import styles from './Footprint.module.css';

/** Sommet n° `i` de l'hexagone (0 : en haut, sens des aiguilles d'une montre), en % du carré. */
function corner(i: number, reach: number) {
  const angle = (i * Math.PI) / 3 - Math.PI / 2;
  const at = (value: number) => Math.round((50 + value * reach * 50) * 100) / 100;
  return { x: at(Math.cos(angle)), y: at(Math.sin(angle)) };
}
const outline = (reach: number[]) => reach.map((r, i) => corner(i, r)).map(({ x, y }) => `${x},${y}`).join(' ');
/** Un joueur au plus bas garde un cœur visible. */
const CORE = 0.1;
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
  const reach = axes.map((axis) => CORE + (1 - CORE) * (axis.share ?? 0));

  const fact = ({ axis, value }: AxisView) => {
    if (value === null) return t('axisNone');
    if (axis === 'late') return t('axisFacts.late', { level: n.short(facts.level), count: n.short(facts.highCost) });
    if (axis === 'variety') return t('axisFacts.variety', { comps: facts.comps, n: facts.n });
    if (axis === 'reroll') return t('axisFacts.reroll', { count: n.short(facts.threeStars) });
    return t(`axisFacts.${axis}`, { value: n.percent(value) });
  };

  return (
    <div className={styles.footprint}>
      {graded ? (
        <div className={styles.figure} aria-hidden="true">
          <svg viewBox="0 0 100 100" className={styles.grid}>
            {[1, 0.75, 0.5, 0.25].map((ring) => (
              <polygon key={ring} points={outline(Array(6).fill(CORE + (1 - CORE) * ring))} />
            ))}
            {axes.map((axis, i) => (
              <line key={axis.axis} x1="50" y1="50" x2={corner(i, 1).x} y2={corner(i, 1).y} />
            ))}
          </svg>
          <span
            className={styles.light}
            style={{ clipPath: `polygon(${reach.map((r, i) => corner(i, r)).map(({ x, y }) => `${x}% ${y}%`).join(', ')})` }}
          />
          <svg viewBox="0 0 100 100" className={styles.shape}>
            <polygon points={outline(reach)} />
          </svg>
          {axes.map((axis, i) => (
            <span
              key={axis.axis}
              className={styles.corner}
              data-corner={i}
              data-tone={axis.grade ? gradeTone(axis.grade) : undefined}
              style={{ left: `${corner(i, 1).x}%`, top: `${corner(i, 1).y}%` }}
            >
              {axis.grade ? <b>{axis.grade}</b> : null}
              {t(`axes.${axis.axis}`)}
            </span>
          ))}
        </div>
      ) : null}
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
