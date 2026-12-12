import { getTranslations } from 'next-intl/server';
import { PageIntro } from '@/components/page/PageIntro';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <PageIntro title={t('title')} intro={t('text')} size="hero">
      <Link href="/">{t('back')}</Link>
    </PageIntro>
  );
}
