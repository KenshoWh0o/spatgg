import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PageIntro } from '@/components/page/PageIntro';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tools.planner');
  return { title: t('title') };
}

/** Outil construit à l'étape 4 de la phase 1, une fois les données du set importées. */
export default async function Page() {
  const t = await getTranslations('tools');
  return (
    <PageIntro
      title={t('planner.title')}
      intro={t('planner.intro')}
      back={{ href: '/', label: t('back') }}
    >
      <p>{t('inProgress')}</p>
    </PageIntro>
  );
}
