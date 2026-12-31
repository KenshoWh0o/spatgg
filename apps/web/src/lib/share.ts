import { writeClipboard } from './clipboard';

/** Partage la page ouverte : le menu du téléphone s'il existe, sinon le lien copié. */
export async function sharePage(title: string): Promise<'shared' | 'copied' | 'refused'> {
  const url = window.location.href;
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    // Menu refermé sans choix : rien à dire.
    await navigator.share({ title, url }).catch(() => {});
    return 'shared';
  }
  return (await writeClipboard(url)) ? 'copied' : 'refused';
}
