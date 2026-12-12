import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/page/ComingSoon';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('stats') };
}

export default async function Page() {
  const t = await getTranslations('nav');
  return <ComingSoon title={t('stats')} />;
}
