import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import { placeTone } from '@/lib/perf';
import styles from './Equalizer.module.css';

/** Une place sur huit. */
const CHANCE = 0.125;

/**
 * Huit barres, une par place de la 1re à la 8e. On voit d'un coup d'œil si une compo, une unité ou un joueur gagne
 * souvent, finit au milieu ou ferme la marche. Mêmes tons que les places : victoire, top 4, défaite.
 * `lg` écrit la part sous chaque barre et la ligne du hasard (12,5 %), nommée à droite.
 */
export function Equalizer({
  places,
  size = 'xs',
  hidden = false,
}: {
  /** Nombre de parties finies à la 1re, 2e … 8e place. */
  places: number[];
  size?: 'xs' | 'md' | 'lg';
  /** Vrai quand les chiffres sont déjà écrits à côté : le dessin est alors ignoré par les lecteurs d'écran. */
  hidden?: boolean;
}) {
  const t = useTranslations('ui');
  const n = numbers(useLocale());
  const total = places.reduce((a, b) => a + b, 0) || 1;
  const shares = places.map((count) => count / total);
  // Échelle commune à tout le site : 25 % remplit la hauteur, sauf si une place dépasse.
  const top = Math.max(0.25, ...shares);
  // Le mot couvre les deux dernières barres : il se pose au-dessus de la plus haute quand elle dépasse la ligne.
  const rise = Math.max(0, ...shares.slice(-2).map((share) => share - CHANCE));
  const label = t('placesLabel', {
    list: shares.map((share, i) => t('placeShare', { place: i + 1, share: n.percent(share) })).join(', '),
  });
  return (
    <span
      className={`${styles.eq} ${styles[size]}`}
      role={hidden ? undefined : 'img'}
      aria-label={hidden ? undefined : label}
      aria-hidden={hidden || undefined}
    >
      {size === 'lg' ? (
        <span className={styles.chance} style={{ ['--h' as string]: CHANCE / top, ['--rise' as string]: rise / top }}>
          <span>{t('chance')}</span>
        </span>
      ) : null}
      {shares.map((share, i) => (
        <span key={i} className={styles.col} data-tone={placeTone(i + 1)}>
          <span className={styles.bar} style={{ ['--h' as string]: Math.round((share / top) * 1000) / 1000 }} />
          {size === 'xs' ? null : <span className={styles.place}>{i + 1}</span>}
          {size === 'lg' ? <span className={styles.value}>{n.percent(share)}</span> : null}
        </span>
      ))}
    </span>
  );
}
