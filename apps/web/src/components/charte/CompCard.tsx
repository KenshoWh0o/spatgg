import { useFormatter, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { averageTone, type Tier } from '@/lib/perf';
import { GradeBadge } from './GradeBadge';
import { UnitIcon, type UnitIconProps } from './UnitIcon';
import perf from './perf.module.css';
import styles from './CompCard.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

type Props = {
  href: string;
  name: string;
  /** Style de jeu déduit, ex. « Fast 8 · Akali carry ». */
  style: string;
  tier: Tier;
  average: number;
  /** Taux entre 0 et 1. */
  top4: number;
  top1: number;
  /**
   * Gain de place moyenne depuis le patch précédent : positif = la compo s'améliore (▲, couleur gain),
   * négatif = elle recule (▼, couleur loss). Absent : la carte montre le taux de jeu à la place.
   */
  trend?: number;
  /** Part des plateaux qui jouent cette compo, entre 0 et 1. */
  play?: number;
  /** Splash du carry, flouté en fond. */
  splashSrc: string;
  units: Omit<UnitIconProps, 'size'>[];
};

/** Carte d'une compo méta sur le splash flouté de son carry ; toute la carte est un lien (charte : CompCard). */
export function CompCard({ href, name, style, tier, average, top4, top1, trend, play, splashSrc, units }: Props) {
  const format = useFormatter();
  const t = useTranslations('ui');
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const up = (trend ?? 0) >= 0;
  return (
    <Link href={href} className={styles.card}>
      <img src={splashSrc} alt="" className={styles.art} loading="lazy" decoding="async" />
      <span className={styles.veil} aria-hidden="true" />
      <span className={styles.content}>
        <span className={styles.head}>
          <GradeBadge kind="tier" value={tier} />
          <span className={styles.titles}>
            <span className={styles.name}>{name}</span>
            <span className={styles.style}>{style}</span>
          </span>
          <span className={styles.average}>
            <span className={`${styles.averageValue} ${TEXT[averageTone(average)]}`}>
              {format.number(average, two)}
            </span>
            <span className={styles.label}>{t('avgPlacement')}</span>
          </span>
        </span>
        <span className={styles.units}>
          {units.map((unit, index) => (
            <UnitIcon key={`${unit.name}-${index}`} {...unit} size="card" />
          ))}
        </span>
        <span className={styles.foot}>
          <span>
            <b>{format.number(top4, { style: 'percent' })}</b> {t('top4')}
          </span>
          <span>
            <b>{format.number(top1, { style: 'percent' })}</b> {t('top1')}
          </span>
          {trend != null ? (
            <span>
              <b className={up ? styles.gain : styles.loss}>
                {up ? '▲' : '▼'} {format.number(Math.abs(trend), two)}
              </b>{' '}
              {t('thisPatch')}
            </span>
          ) : null}
          {play != null ? (
            <span>
              <b>{format.number(play, { style: 'percent', maximumFractionDigits: 1 })}</b> {t('played')}
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}
