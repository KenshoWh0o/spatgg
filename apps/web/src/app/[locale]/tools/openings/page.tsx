import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { OpeningsTool, OpeningsToolFromUrl } from '@/components/openings/OpeningsTool';
import { Note } from '@/components/ui/Note';
import { openingsData } from '@/lib/openings-data';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('openings');
  return { title: t('title'), description: t('description') };
}

/** Rencontres : celle de ma partie, ce qu'elle change, et le rang que peuvent avoir mes trois augments. */
export default async function Page() {
  const data = openingsData(await getLocale());
  const t = await getTranslations('openings');
  const notes = (
    <Note title={t('noteTitle')}>
      <p>{t('oddsNote')}</p>
      <p>{t('assume')}</p>
    </Note>
  );
  return (
    <Suspense fallback={<OpeningsTool data={data}>{notes}</OpeningsTool>}>
      <OpeningsToolFromUrl data={data}>{notes}</OpeningsToolFromUrl>
    </Suspense>
  );
}
