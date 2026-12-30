import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { TraitTable } from '@/components/stats/TraitTable';
import { StatsHead } from '@/components/stats/StatsHead';
import { statsVisible } from '@/lib/comps';
import { traitRows } from '@/lib/stat-tables';
import styles from '../page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.traits'), description: t('descriptions.traits') };
}

/** Statistiques des traits : ce que vaut chaque palier. */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations('statsPage');
  return (
    <div className={styles.page}>
      <StatsHead current="traits" locale={locale} />
      {statsVisible ? <TraitTable rows={traitRows(locale)} /> : <p>{t('off')}</p>}
    </div>
  );
}
