import { getTranslations } from 'next-intl/server';
import styles from './StatsSample.module.css';

/**
 * Échantillon des stats (rang, serveur, file) et rappel que c'est une version d'essai.
 * Ce ne sont pas des filtres : un seul échantillon existe pour l'instant, d'où des étiquettes, pas des boutons.
 */
export async function StatsSample() {
  const t = await getTranslations('metaPage');
  return (
    <div className={styles.sample}>
      <ul className={styles.pills} aria-label={t('filtersLabel')}>
        <li className={styles.pill}>{t('rank')}</li>
        <li className={styles.pill}>{t('region')}</li>
        <li className={styles.pill}>{t('queue')}</li>
      </ul>
      <p className={styles.private}>{t('privateNote')}</p>
    </div>
  );
}
