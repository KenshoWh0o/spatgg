import { describe, expect, it } from 'vitest';
import { matchesSearch, normalizeSearch, searchEntries, type SearchEntry } from '../src/lib/search';

describe('normalizeSearch', () => {
  it('retire les accents et met en minuscules', () => {
    expect(normalizeSearch('Séraphine')).toBe('seraphine');
  });

  it('replie et rogne les espaces', () => {
    expect(normalizeSearch('  K/DA   Akali ')).toBe('k/da akali');
  });
});

describe('matchesSearch', () => {
  it('trouve un nom accentué tapé sans accents, et tout passe quand la recherche est vide', () => {
    expect(matchesSearch('Séraphine', 'seraphine')).toBe(true);
    expect(matchesSearch('Séraphine', '  SÉRA ')).toBe(true);
    expect(matchesSearch('Kayle', '')).toBe(true);
    expect(matchesSearch('Kayle', 'jinx')).toBe(false);
  });
});

describe('searchEntries', () => {
  const entry = (kind: SearchEntry['kind'], label: string, keys = ''): SearchEntry => ({
    kind,
    label,
    sub: '',
    href: `/${kind}/${label}`,
    icon: null,
    keys,
  });
  const entries = [
    entry('page', 'Kayou'),
    entry('item', 'Lame de Kayle'),
    entry('comp', 'Attaquant Mel', 'kayle mel zeri'),
    entry('champion', 'Kayle', 'pentakill attaquant'),
    entry('comp', 'Jazz Kayle', 'kayle jazz'),
    entry('comp', 'K/DA Akali', 'akali'),
    entry('page', 'Méta'),
  ];

  it('classe : libellé qui commence par la recherche, puis un mot du libellé, puis les mots-clés', () => {
    expect(searchEntries(entries, 'kay').map((e) => e.label)).toEqual([
      'Kayle',
      'Kayou',
      'Jazz Kayle',
      'Lame de Kayle',
      'Attaquant Mel',
    ]);
  });

  it("à rang égal, range par type (compo, champion, trait, objet, page) puis dans l'ordre des entrées", () => {
    const tie = [entry('page', 'Bb'), entry('item', 'Ba'), entry('comp', 'Bz'), entry('comp', 'Bc')];
    expect(searchEntries(tie, 'b').map((e) => e.label)).toEqual(['Bz', 'Bc', 'Ba', 'Bb']);
  });

  it('trouve aussi un morceau de mot du libellé, après les débuts de mots et avant les mots-clés', () => {
    expect(searchEntries(entries, 'ayle').map((e) => e.label)).toEqual([
      'Jazz Kayle',
      'Kayle',
      'Lame de Kayle',
      'Attaquant Mel',
    ]);
  });

  it('ignore accents, casse et ponctuation : « kda » trouve K/DA', () => {
    expect(searchEntries(entries, 'KDA')[0].label).toBe('K/DA Akali');
    expect(searchEntries(entries, 'meta')[0].label).toBe('Méta');
  });

  it('une recherche vide propose les 5 premières compos puis les pages', () => {
    const many = [...Array.from({ length: 7 }, (_, i) => entry('comp', `C${i}`)), entry('champion', 'X'), ...entries];
    expect(searchEntries(many, '  ').map((e) => e.label)).toEqual(['C0', 'C1', 'C2', 'C3', 'C4', 'Kayou', 'Méta']);
  });

  it('limite le nombre de résultats', () => {
    expect(searchEntries(entries, 'a', 2)).toHaveLength(2);
  });
});
