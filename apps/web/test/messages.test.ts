import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../messages/en.json';
import fr from '../messages/fr.json';

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out.set(path, v);
    else for (const [p, s] of leaves(v, path)) out.set(p, s);
  }
  return out;
}

/** Clés volontairement vides dans une langue : la traduction française du texte légal n'existe qu'en français. */
const ALLOWED_EMPTY = { fr: [] as string[], en: ['footer.legalTranslation'] };

describe('textes FR et EN', () => {
  const f = leaves(fr as Tree);
  const e = leaves(en as Tree);

  it('ont exactement les mêmes clés', () => {
    expect([...f.keys()].sort()).toEqual([...e.keys()].sort());
  });

  it('n’ont aucun texte vide (hors exceptions voulues)', () => {
    const emptyFr = [...f].filter(([k, v]) => !v.trim() && !ALLOWED_EMPTY.fr.includes(k));
    const emptyEn = [...e].filter(([k, v]) => !v.trim() && !ALLOWED_EMPTY.en.includes(k));
    expect(emptyFr).toEqual([]);
    expect(emptyEn).toEqual([]);
  });

  it('affichent le texte légal de Riot en anglais dans les deux langues', () => {
    expect(f.get('footer.legal')).toBe(e.get('footer.legal'));
    expect(f.get('footer.legal')).toMatch(/Riot Games/);
  });

  it('accordent « partie » au nombre (1 partie, 2 parties)', () => {
    const tf = createTranslator({ locale: 'fr', messages: fr });
    const te = createTranslator({ locale: 'en', messages: en });
    for (const key of ['statsPage.games', 'compPage.games', 'emblemsPage.exact'] as const) {
      expect(tf(key, { count: 1 })).toBe('1 partie');
      expect(tf(key, { count: 2 })).toBe('2 parties');
      expect(te(key, { count: 1 })).toBe('1 game');
    }
    expect(tf('compPage.placementLabel', { place: 1, count: 1 })).toBe('1re place : 1 partie');
    expect(tf('emblemsPage.partial', { count: 1, covered: 2, total: 3 })).toBe('1 partie avec 2 de tes 3 emblèmes');
  });
});
