import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ToolRack } from '@/components/tools/ToolRack';
import { toolsData } from '@/lib/tools-data';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('toolsPage');
  return { title: t('title'), description: t('description') };
}

/** Les outils, chacun déjà en marche : on ouvre directement sur son plateau, son composant ou son champion. */
export default async function Tools() {
  const t = await getTranslations('toolsPage');
  return (
    <div className={styles.page}>
      <header>
        <h1>{t('title')}</h1>
        <p>{t('lead')}</p>
      </header>
      <ToolRack data={toolsData(await getLocale())} />
    </div>
  );
}
