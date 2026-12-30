import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PatchPage, patchMetadata } from '@/components/patch/PatchPage';
import { patchOf, patchVersions } from '@/lib/patch-view';

/** Toutes les versions connues sont construites au build ; les autres donnent une vraie page 404. */
export function generateStaticParams() {
  return patchVersions().map((version) => ({ version }));
}

/** L'adresse inconnue doit rester une vraie 404 (voir meta/[compo]). */
export const instant = false;

export async function generateMetadata({ params }: PageProps<'/[locale]/patch/[version]'>): Promise<Metadata> {
  return patchMetadata((await params).version);
}

/** La page durable d'un patch : /patch/19.2 parlera toujours du 19.2. */
export default async function Page({ params }: PageProps<'/[locale]/patch/[version]'>) {
  const { version } = await params;
  if (!patchOf(version)) notFound();
  return <PatchPage version={version} />;
}
