import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Planner, PlannerFromUrl } from '@/components/planner/Planner';
import { plannerData } from '@/lib/planner-data';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('planner');
  return { title: t('title'), description: t('description') };
}

/** Planificateur : à quoi ressemble mon équipe, et que lui manque-t-il ? */
export default async function Page() {
  const data = plannerData(await getLocale());
  return (
    <Suspense fallback={<Planner data={data} />}>
      <PlannerFromUrl data={data} />
    </Suspense>
  );
}
