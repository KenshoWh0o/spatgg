import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { AugmentLibrary, AugmentLibraryFromUrl } from '@/components/stats/AugmentLibrary';
import { StatsHead } from '@/components/stats/StatsHead';
import { augmentRows } from '@/lib/augments';
import styles from '../page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.augments'), description: t('descriptions.augments') };
}

/** La bibliothèque d'augments : aucun résultat, et la page dit pourquoi. */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations('statsPage');
  const rows = augmentRows(locale);
  return (
    <div className={styles.page}>
      <StatsHead current="augments" locale={locale} />
      <p className={styles.note}>{t('augmentsText')}</p>
      <Suspense fallback={<AugmentLibrary rows={rows} />}>
        <AugmentLibraryFromUrl rows={rows} />
      </Suspense>
    </div>
  );
}
