import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ChampionTable } from '@/components/stats/ChampionTable';
import { previousPatch, statsAbout, StatsNote, StatsOff } from '@/components/stats/StatsPage';
import { statsVisible } from '@/lib/comps';
import { THIN } from '@/lib/stat-rows';
import { unitRows } from '@/lib/stat-tables';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.champions'), description: t('descriptions.champions') };
}

/** Statistiques des champions, comparés à ceux du même coût. */
export default async function Page() {
  if (!statsVisible) return <StatsOff current="champions" />;
  const t = await getTranslations('statsPage');
  return (
    <>
      <ChampionTable rows={unitRows(await getLocale())} about={await statsAbout()} previous={previousPatch} />
      <StatsNote thin={THIN} moved>
        <p>{t('vsCostText')}</p>
        <p>{t('partsText')}</p>
      </StatsNote>
    </>
  );
}
