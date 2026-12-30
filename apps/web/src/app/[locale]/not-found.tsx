import { getTranslations } from 'next-intl/server';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import styles from './not-found.module.css';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <div className={styles.page}>
      <h1>{t('title')}</h1>
      <p>{t('text')}</p>
      <Link href="/meta" className={controls.button}>
        {t('back')}
      </Link>
    </div>
  );
}
