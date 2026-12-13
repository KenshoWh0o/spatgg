import { useFormatter, useTranslations } from 'next-intl';
import { GradeBadge } from '@/components/charte/GradeBadge';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { averageTone, type Tier } from '@/lib/perf';
import styles from './CompPoster.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

type Props = {
  href: string;
  name: string;
  /** Style de jeu court, ex. « Reroll niveau 6 ». */
  style: string;
  tier: Tier;
  average: number;
  /** Illustration nette du carry. */
  art: string;
};

/** Affiche d'une compo (maquette accueil, « Top compos du patch ») : illustration du carry, tier, nom, place moyenne. */
export function CompPoster({ href, name, style, tier, average, art }: Props) {
  const format = useFormatter();
  const t = useTranslations('ui');
  return (
    <Link href={href} className={styles.poster} data-tier={tier}>
      <img src={art} alt="" className={styles.art} loading="lazy" decoding="async" />
      <span className={styles.badge}>
        <GradeBadge kind="tier" value={tier} size="sm" />
      </span>
      <span className={styles.body}>
        <span className={styles.name}>{name}</span>
        <span className={styles.style}>{style}</span>
        <span className={styles.average}>
          <span className={`${styles.value} ${TEXT[averageTone(average)]}`}>
            {format.number(average, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>{' '}
          {t('avgPlacement')}
        </span>
      </span>
    </Link>
  );
}
