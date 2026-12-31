'use client';

import { useTranslations } from 'next-intl';
import { writeClipboard } from '@/lib/clipboard';
import { say } from './Said';

/** Copie un code et le dit ; `done` remplace la phrase habituelle. Refusée, la copie donne le code à recopier. */
export function useCopy() {
  const t = useTranslations('copy');
  return async (code: string, done?: string): Promise<boolean> => {
    const ok = await writeClipboard(code);
    say(ok ? (done ?? t('done')) : t('refused', { code }), !ok);
    return ok;
  };
}
