import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/page/ComingSoon';
import { CATEGORIES, StatsView, type Category } from '@/components/stats/StatsView';
import { statsVisible } from '@/lib/stats';

/** Les champions vivent à /stats ; les autres catégories ont leur adresse. */
const OTHERS = CATEGORIES.filter((c) => c !== 'champions');
const isCategory = (value: string): value is Category => (OTHERS as readonly string[]).includes(value);

export function generateStaticParams() {
  return OTHERS.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/stats/[category]'>): Promise<Metadata> {
  const { category } = await params;
  const t = await getTranslations('statsPage');
  return { title: isCategory(category) ? `${t(`categories.${category}`)} · ${t('title')}` : t('title') };
}

export default async function Page({ params }: PageProps<'/[locale]/stats/[category]'>) {
  const { category } = await params;
  const t = await getTranslations('statsPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  if (!isCategory(category)) notFound();
  return <StatsView category={category} />;
}
