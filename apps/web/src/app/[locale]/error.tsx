'use client';

import { useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import styles from './error.module.css';

/**
 * Une page qui n'a pas pu s'afficher : un fichier perdu en changeant de page, un serveur en panne. L'en-tête et la barre
 * restent là. Recharger redemande tout, même ce que le navigateur croit déjà perdu.
 */
export default function PageError() {
  const t = useTranslations('pageError');
  return (
    <div className={styles.failed}>
      <title>{t('title')}</title>
      <h1>{t('title')}</h1>
      <p>{t('text')}</p>
      <button type="button" className={`${controls.button} ${controls.primary}`} onClick={() => window.location.reload()}>
        {t('retry')}
      </button>
    </div>
  );
}
