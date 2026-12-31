import { useLocale, useTranslations } from 'next-intl';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { numbers } from '@/lib/format';
import styles from './LastPlaces.module.css';

/** Les dernières places d'un joueur sur une ligne, la plus récente d'abord, et leur moyenne. */
export function LastPlaces({ places }: { places: number[] }) {
  const t = useTranslations('player.last');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  const count = places.length;
  if (!count) return null;
  const avg = n.place(places.reduce((a, b) => a + b, 0) / count);
  return (
    <div className={styles.last} data-tip={`text:${t('tip', { count, avg })}`}>
      <span className={styles.title}>{t('title', { count })}</span>
      <ol className={styles.places} aria-label={t('list', { count })}>
        {places.map((place, i) => (
          <li key={i}>
            <PlaceTile place={place} size="sm" label={tu('place', { place })} />
          </li>
        ))}
      </ol>
      <span className={styles.avg}>{t('avg', { avg })}</span>
    </div>
  );
}
