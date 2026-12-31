import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { typesetMessages } from '@/i18n/typeset';
import en from '../messages/en.json';
import fr from '../messages/fr.json';

const leaves = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(leaves) : [];

describe('composition des messages', () => {
  it('colle les signes doubles, les pourcentages et les unités à leur mot, en français', () => {
    const loose = leaves(typesetMessages(fr, 'fr')).filter((text) => /\S [;?!»%]|\S :(?!:)|« |[\d}] PO\b/.test(text));
    expect(loose).toEqual([]);
  });

  it('garde chaque message lisible par l’application', () => {
    const errors: string[] = [];
    const messages = typesetMessages(fr, 'fr');
    const t = createTranslator({ locale: 'fr', messages, onError: (e) => errors.push(e.message) });
    expect(t('patchPage.row.pending', { date: '18 décembre' })).toContain('décembre\u00a0: pas');
    expect(t('patchPage.list.shown', { count: 2 })).toBe('2 changements');
    expect(errors).toEqual([]);
  });

  it('laisse l’anglais tel quel', () => {
    expect(typesetMessages(en, 'en')).toBe(en);
  });
});
