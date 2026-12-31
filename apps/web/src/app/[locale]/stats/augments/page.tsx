import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { AugmentLibrary, AugmentLibraryFromUrl } from '@/components/stats/AugmentLibrary';
import { Note } from '@/components/ui/Note';
import { augmentRows } from '@/lib/augments';
import { game } from '@/lib/game';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.augments'), description: t('descriptions.augments') };
}

/** La bibliothèque d'augments : aucun résultat, et la page dit pourquoi. */
export default async function Page() {
  const t = await getTranslations('statsPage');
  const rows = augmentRows(await getLocale());
  const scope = { count: game.augments.filter((a) => !a.upcoming).length, patch: game.meta.patch };
  const about = { note: t('augmentsNote', scope), short: t('augmentsShort', scope) };
  return (
    <>
      <Suspense fallback={<AugmentLibrary rows={rows} about={about} />}>
        <AugmentLibraryFromUrl rows={rows} about={about} />
      </Suspense>
      <Note title={t('augmentsWhy')}>
        <p>{t('augmentsText')}</p>
      </Note>
    </>
  );
}
