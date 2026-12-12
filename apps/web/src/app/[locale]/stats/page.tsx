import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/page/ComingSoon';
import { StatsView } from '@/components/stats/StatsView';
import { statsVisible } from '@/lib/stats';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('title') };
}

/** Stats : les champions (catégorie par défaut). Phase 2, privée tant que Riot n'a pas validé. */
export default async function Page() {
  const t = await getTranslations('statsPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  return <StatsView category="champions" />;
}
