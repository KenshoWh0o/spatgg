import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ItemTable } from '@/components/stats/ItemTable';
import { StatsHead } from '@/components/stats/StatsHead';
import { statsVisible } from '@/lib/comps';
import { itemRows } from '@/lib/stat-tables';
import styles from '../page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('statsPage');
  return { title: t('titles.items'), description: t('descriptions.items') };
}

/** Statistiques des objets : ce que chacun change pour son porteur. */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations('statsPage');
  return (
    <div className={styles.page}>
      <StatsHead current="items" locale={locale} />
      {statsVisible ? <ItemTable rows={itemRows(locale)} /> : <p>{t('off')}</p>}
    </div>
  );
}
