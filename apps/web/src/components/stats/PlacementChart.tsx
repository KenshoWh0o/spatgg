import { useFormatter, useTranslations } from 'next-intl';
import { PlacementTile } from '@/components/charte/PlacementTile';
import perf from '@/components/charte/perf.module.css';
import { placeTone, type Place } from '@/lib/perf';
import styles from './PlacementChart.module.css';

/**
 * Répartition des 8 places d'une compo : une barre par place, le nombre de parties écrit au-dessus,
 * la tuile de place dessous (la couleur suit l'échelle de performance, le chiffre reste toujours lisible).
 */
export function PlacementChart({ placements }: { placements: number[] }) {
  const t = useTranslations('compPage');
  const format = useFormatter();
  const max = Math.max(1, ...placements);
  return (
    <ol className={styles.chart}>
      {placements.map((count, index) => {
        const place = (index + 1) as Place;
        const label = t('placementLabel', { place, count });
        return (
          <li key={place} className={styles.column} title={label}>
            <span className="sr-only">{label}</span>
            <span className={styles.value} aria-hidden="true">
              {format.number(count)}
            </span>
            <span className={styles.track} aria-hidden="true">
              <span
                className={`${styles.bar} ${perf[placeTone(place)]}`}
                style={{ blockSize: `${Math.max(2, Math.round((count / max) * 100))}%` }}
              />
            </span>
            <span aria-hidden="true">
              <PlacementTile place={place} size="sm" />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
