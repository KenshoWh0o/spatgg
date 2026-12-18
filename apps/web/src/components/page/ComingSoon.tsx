import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { PageIntro } from './PageIntro';
import styles from './ComingSoon.module.css';

/**
 * Onglets des phases 2 et 3 : la navigation fonctionne déjà, la page annonce ce qui arrive. `text` remplace
 * l'explication par défaut (les stats en préparation) quand la page attend autre chose.
 */
export async function ComingSoon({ title, text }: { title: string; text?: string }) {
  const t = await getTranslations('soon');
  return (
    <PageIntro title={title} size="hero">
      <span className={styles.badge}>{t('badge')}</span>
      <p className={styles.text}>
        <strong>{t('title')}.</strong> {text ?? t('text')}
      </p>
      <Link href="/" className={styles.link}>
        {t('back')}
      </Link>
    </PageIntro>
  );
}
