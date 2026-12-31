import { getTranslations } from 'next-intl/server';
import { OpenSearch } from '@/components/search/OpenSearch';
import { Actions, EmptyStage } from '@/components/stage/EmptyStage';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  const tc = await getTranslations('comp');
  const tn = await getTranslations('nav');
  return (
    <EmptyStage title={t('title')} back={{ href: '/meta', before: tc('backBefore'), to: tn('meta') }}>
      <p>{t('text')}</p>
      <Actions>
        <OpenSearch label={tn('search')} />
        <Link href="/meta" className={controls.button}>
          {t('back')}
        </Link>
      </Actions>
    </EmptyStage>
  );
}
