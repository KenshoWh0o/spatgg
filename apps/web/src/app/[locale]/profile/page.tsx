import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ComingSoon } from '@/components/page/ComingSoon';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav');
  return { title: t('profile') };
}

/** Profil d'un joueur : attend la clé de production de Riot (recherche en direct), et le dit. */
export default async function Page() {
  const t = await getTranslations('nav');
  const tp = await getTranslations('profilePage');
  return <ComingSoon title={t('profile')} text={tp('soon')} />;
}
