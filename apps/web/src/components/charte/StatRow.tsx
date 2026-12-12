import { useFormatter, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { averageTone } from '@/lib/perf';
import perf from './perf.module.css';
import styles from './StatRow.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

type Props = {
  rank: number;
  iconSrc: string;
  name: string;
  /** Taux de top 4, entre 0 et 1. */
  top4: number;
  average: number;
  href: string;
};

/** Ligne d'un classement de stats, sur fond plein, toute la ligne mène au détail (charte : StatRow). */
export function StatRow({ rank, iconSrc, name, top4, average, href }: Props) {
  const format = useFormatter();
  const t = useTranslations('ui');
  return (
    <Link href={href} className={styles.row}>
      <span className={styles.rank}>{rank}</span>
      <img src={iconSrc} alt="" className={styles.icon} loading="lazy" decoding="async" />
      <span className={styles.main}>
        <span className={styles.name}>{name}</span>
        <span className={styles.track} aria-hidden="true">
          <span className={styles.bar} style={{ inlineSize: `${Math.round(top4 * 100)}%` }} />
        </span>
      </span>
      <span className={styles.numbers}>
        <span className={`${styles.average} ${TEXT[averageTone(average)]}`}>
          {format.number(average, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className={styles.label}>
          {format.number(top4, { style: 'percent' })} {t('top4')}
        </span>
      </span>
    </Link>
  );
}
