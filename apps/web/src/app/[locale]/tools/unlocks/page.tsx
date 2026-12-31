import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Note } from '@/components/ui/Note';
import { UnlockTool } from '@/components/unlocks/UnlockTool';
import { unlocksData } from '@/lib/unlocks-data';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('unlocks');
  return { title: t('title'), description: t('description') };
}

/** Déblocages : comment avoir chaque champion à débloquer, dès quand, et est-ce que ça vaut le coup ? */
export default async function Page() {
  const t = await getTranslations('unlocks');
  return (
    <UnlockTool data={unlocksData(await getLocale())}>
      <Note title={t('once.title')}>
        {(['slot', 'pool', 'ignored', 'contested', 'source'] as const).map((key) => (
          <p key={key}>{t(`once.${key}`)}</p>
        ))}
      </Note>
      <Note title={t('noteTitle')}>
        <p>{t('note')}</p>
      </Note>
    </UnlockTool>
  );
}
