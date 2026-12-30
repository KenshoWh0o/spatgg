import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { OpeningsTool, OpeningsToolFromUrl } from '@/components/openings/OpeningsTool';
import { Unlocks } from '@/components/openings/Unlocks';
import { openingsData } from '@/lib/openings-data';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('openings');
  return { title: t('title'), description: t('description') };
}

/** Début de partie : la rencontre qu'on a, le rang des trois augments, et les champions à débloquer. */
export default async function Page() {
  const data = openingsData(await getLocale());
  const unlocks = <Unlocks data={data} />;
  return (
    <Suspense fallback={<OpeningsTool data={data}>{unlocks}</OpeningsTool>}>
      <OpeningsToolFromUrl data={data}>{unlocks}</OpeningsToolFromUrl>
    </Suspense>
  );
}
