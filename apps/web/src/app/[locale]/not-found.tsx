import { getTranslations } from 'next-intl/server';
import { EmptyStage } from '@/components/stage/EmptyStage';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <EmptyStage>
      <h1>{t('title')}</h1>
      <p>{t('text')}</p>
      <Link href="/meta" className={controls.button}>
        {t('back')}
      </Link>
    </EmptyStage>
  );
}
