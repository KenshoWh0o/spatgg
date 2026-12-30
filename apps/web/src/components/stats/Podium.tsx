import { useLocale, useTranslations } from 'next-intl';
import { StageArt, type ArtView } from '@/components/stage/StageArt';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import styles from './Podium.module.css';

export type Star = { id: string; name: string; cost: number; href: string; art: ArtView; avg: number; n: number };

/** Les meilleurs sur scène, côte à côte : une tranche d'illustration par champion, son nom et sa place moyenne. */
export function Podium({ stars }: { stars: Star[] }) {
  const t = useTranslations('ui');
  const n = numbers(useLocale());
  return (
    <ol className={styles.podium}>
      {stars.map((star) => (
        <li key={star.id} data-cost={star.cost > 5 ? 7 : star.cost}>
          <Link href={star.href} prefetch={false} data-tip={`unit:${star.id}`}>
            <StageArt arts={[star.art]} className={styles.art} />
            <span className={styles.name}>{star.name}</span>
            <span className={styles.figures}>
              <b data-tier={averageTier(star.avg)}>{n.place(star.avg)}</b> {t('boards', { count: star.n })}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
