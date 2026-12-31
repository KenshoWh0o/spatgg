import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { statsAbout, StatsNote, StatsOff } from '@/components/stats/StatsPage';
import { TraitTable } from '@/components/stats/TraitTable';
import { statsVisible } from '@/lib/comps';
import { THIN_STEP } from '@/lib/stat-rows';
import { traitRows } from '@/lib/stat-tables';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.traits'), description: t('descriptions.traits') };
}

/** Statistiques des traits : ce que vaut chaque palier. */
export default async function Page() {
  if (!statsVisible) return <StatsOff current="traits" />;
  const t = await getTranslations('statsPage');
  return (
    <>
      <TraitTable rows={traitRows(await getLocale())} about={await statsAbout()} />
      <StatsNote thin={THIN_STEP}>
        <p>{t('traitsText')}</p>
      </StatsNote>
    </>
  );
}
