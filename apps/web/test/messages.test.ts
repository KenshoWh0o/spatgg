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

  it('accordent les noms au nombre (1 partie, 2 parties)', () => {
    const tf = createTranslator({ locale: 'fr', messages: fr });
    const te = createTranslator({ locale: 'en', messages: en });
    expect(tf('ui.games', { count: 1 })).toBe('1 partie');
    expect(tf('ui.games', { count: 2 })).toBe('2 parties');
    expect(te('ui.games', { count: 1 })).toBe('1 game');
    expect(tf('ui.boards', { count: 1 })).toBe('1 plateau');
    expect(tf('metaPage.some', { count: 0, total: 42 })).toBe('0 compo sur 42');
    expect(tf('search.results', { count: 0 })).toBe('aucun résultat');
    expect(tf('playerSearch.games', { count: 1 })).toBe('1 partie connue');
  });

  it('écrivent « 1re », puis « 2e »', () => {
    const tf = createTranslator({ locale: 'fr', messages: fr });
    expect(tf('ui.place', { place: 1 })).toBe('1re place');
    expect(tf('ui.place', { place: 2 })).toBe('2e place');
  });

  it('gardent des phrases sans tiret long ni point médian', () => {
    for (const [key, text] of [...f, ...e]) expect(text, key).not.toMatch(/[—·]/);
  });
});
