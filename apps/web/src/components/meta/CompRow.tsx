import { useFormatter, useTranslations } from 'next-intl';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { UnitIcon, type UnitIconProps } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { averageTone, type Tier } from '@/lib/perf';
import styles from './CompRow.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

export type CompRowProps = {
  href: string;
  name: string;
  /** Style de jeu et nombre de parties, ex. « Reroll niveau 6, 82 parties ». */
  style: string;
  tier: Tier;
  average: number;
  top4: number;
  top1: number;
  play: number;
  /** Peu de parties : chiffres grisés (charte : en dessous du seuil, la ligne est atténuée). */
  small?: boolean;
  splashSrc: string;
  units: Omit<UnitIconProps, 'size'>[];
};

/**
 * Une compo de la méta sur une ligne (maquette meta-ordinateur) : nom et style, plateau, puis les
 * chiffres en colonnes. Sur mobile, les chiffres passent sous le plateau avec leur libellé.
 * Toute la ligne est un lien vers la fiche ; le splash flouté du carry sert de fond (charte, méta).
 */
export function CompRow({ href, name, style, tier, average, top4, top1, play, small, splashSrc, units }: CompRowProps) {
  const format = useFormatter();
  const t = useTranslations('ui');
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number) => format.number(x, { style: 'percent' });
  return (
    <Link href={href} className={`${styles.row} ${small ? styles.small : ''}`}>
      <img src={splashSrc} alt="" className={styles.art} loading="lazy" decoding="async" />
      <span className={styles.veil} aria-hidden="true" />
      <span className={styles.head}>
        <GradeBadge kind="tier" value={tier} />
        <span className={styles.titles}>
          <span className={styles.name}>{name}</span>
          <span className={styles.style}>{style}</span>
        </span>
      </span>
      <span className={styles.units}>
        {units.map((unit, index) => (
          <UnitIcon key={`${unit.name}-${index}`} {...unit} size="card" />
        ))}
      </span>
      <span className={`${styles.cell} ${styles.average}`}>
        <span className={`${styles.value} ${TEXT[averageTone(average)]}`}>{format.number(average, two)}</span>
        <span className={styles.label}>{t('avgPlacement')}</span>
      </span>
      <span className={styles.foot}>
        <span className={styles.cell}>
          <span className={styles.value}>{pct(top4)}</span>
          <span className={styles.label}>{t('top4')}</span>
        </span>
        <span className={styles.cell}>
          <span className={styles.value}>{pct(top1)}</span>
          <span className={styles.label}>{t('top1')}</span>
        </span>
        <span className={styles.cell}>
          <span className={styles.value}>{format.number(play, { style: 'percent', maximumFractionDigits: 1 })}</span>
          <span className={styles.label}>{t('played')}</span>
        </span>
      </span>
    </Link>
  );
}
