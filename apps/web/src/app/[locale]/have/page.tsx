import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HaveTool, HaveToolFromUrl } from '@/components/have/HaveTool';
import { stats } from '@/lib/comps';
import { numbers } from '@/lib/format';
import { haveData } from '@/lib/have-data';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('havePage');
  return { title: t('title'), description: t('description') };
}

/** « J'ai quoi ? » : ce qu'on a en main, ce qu'on peut en faire, et les compos où ça sert. */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations('havePage');
  const data = haveData(locale);
  const how = (
    <section className={styles.how} aria-labelledby="classement">
      <h2 id="classement">{t('howTitle')}</h2>
      <p>{t('howStart', { games: numbers(locale).count(stats.meta.games) })}</p>
      <ul>
        {(['items', 'emblems', 'units'] as const).map((key) => (
          <li key={key}>{t(`how.${key}`)}</li>
        ))}
      </ul>
      <p>{t('howEnd')}</p>
    </section>
  );
  return (
    <Suspense fallback={<HaveTool data={data}>{how}</HaveTool>}>
      <HaveToolFromUrl data={data}>{how}</HaveToolFromUrl>
    </Suspense>
  );
}
