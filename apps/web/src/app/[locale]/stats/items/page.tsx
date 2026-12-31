import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ItemTable } from '@/components/stats/ItemTable';
import { previousPatch, statsAbout, StatsNote, StatsOff } from '@/components/stats/StatsPage';
import { statsVisible } from '@/lib/comps';
import { THIN } from '@/lib/stat-rows';
import { itemRows } from '@/lib/stat-tables';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.items'), description: t('descriptions.items') };
}

/** Statistiques des objets : ce que chacun change pour son porteur. */
export default async function Page() {
  if (!statsVisible) return <StatsOff current="items" />;
  const t = await getTranslations('statsPage');
  return (
    <>
      <ItemTable rows={itemRows(await getLocale())} about={await statsAbout()} previous={previousPatch} />
      <StatsNote thin={THIN} moved>
        <p>{t('effectText')}</p>
      </StatsNote>
    </>
  );
}
