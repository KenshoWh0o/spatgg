import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { EmblemPicker } from '@/components/emblems/EmblemPicker';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { packPicker } from '@/lib/emblem-pack';
import { pickerProps } from '@/lib/emblem-picker';
import { game } from '@/lib/game';
import { stats, statsVisible } from '@/lib/stats';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('emblemsPage');
  return { title: t('title') };
}

/**
 * Outil Emblèmes (phase 2) : saisie manuelle de 1 à 4 emblèmes, plusieurs compos proposées à partir de
 * statistiques figées. Aucune lecture de la partie en cours (règles de Riot, dossier d'expertise section 12).
 */
export default async function Page() {
  const t = await getTranslations('emblemsPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const tm = await getTranslations('metaPage');
  const locale = await getLocale();
  const format = await getFormatter();
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });
  const sample = { games: format.number(stats.meta.games), from: date(stats.meta.from), to: date(stats.meta.to) };

  return (
    <>
      <PageIntro title={t('title')} intro={t('intro')} />
      <EmblemPicker data={packPicker(pickerProps(locale))} patch={game.meta.patch} />
      <DataNotes
        title={t('dataTitle')}
        notes={[t('rules'), tm('dataSample', sample), tm('privateNote'), t('dataMethod'), t('dataLimit')]}
      />
    </>
  );
}
