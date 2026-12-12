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
});
