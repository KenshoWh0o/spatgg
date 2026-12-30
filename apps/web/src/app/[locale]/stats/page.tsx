import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ChampionTable } from '@/components/stats/ChampionTable';
import { StatsHead } from '@/components/stats/StatsHead';
import { statsVisible } from '@/lib/comps';
import { unitRows } from '@/lib/stat-tables';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.champions'), description: t('descriptions.champions') };
}

/** Statistiques des champions : les meilleurs porteurs sur scène, puis tous les champions, comparés à coût égal. */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations('statsPage');
  return (
    <div className={styles.page}>
      <StatsHead current="champions" locale={locale} />
      {statsVisible ? <ChampionTable rows={unitRows(locale)} /> : <p>{t('off')}</p>}
    </div>
  );
}
