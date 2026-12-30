import { describe, expect, it } from 'vitest';
import { findRows, hasWords, matchesSearch, normalizeSearch, searchEntries, wordsOf, type SearchEntry } from '../src/lib/search';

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

describe('hasWords, le filtre des tableaux', () => {
  const keys = "lame d'infini epee bf gants d'entrainement infinity edge ie k/da";
  const has = (query: string) => hasWords(keys, wordsOf(query));
  it('demande tous les mots, dans n’importe quel ordre ; rien de tapé laisse tout passer', () => {
    expect(has('  Infini LAME ')).toBe(true);
    expect(has('lame larme')).toBe(false);
    expect(has('')).toBe(true);
  });
  it('jusqu’à trois caractères : le début d’un mot, pas un morceau pris au milieu', () => {
    expect(has('ie')).toBe(true);
    expect(has('in')).toBe(true);
    expect(has('k/')).toBe(true);
    expect(has('ng')).toBe(false);
    expect(hasWords('serie de victoires', ['ie'])).toBe(false);
    // « HoJ » est la Main de la justice (Hand of Justice), pas la Lance de SHOJin.
    expect(hasWords('spear of shojin', ['hoj'])).toBe(false);
  });
  it('à partir de quatre, n’importe où dans un mot', () => {
    expect(has('nfin')).toBe(true);
  });
});

describe('findRows, un filtre et une recherche ensemble', () => {
  const rows = [
    { keys: 'jinx', cost: 2 },
    { keys: 'jax garde du corps', cost: 3 },
    { keys: 'jhin', cost: 4 },
  ];
  const find = (query: string, cost: number) => {
    const { rows: found, beyond } = findRows(rows, query, (row) => row.cost === cost);
    return [found.map((row) => row.keys.split(' ')[0]), beyond];
  };
  it('garde ce qui passe les deux', () => {
    expect(find('', 4)).toEqual([['jhin'], false]);
    expect(find('jh', 4)).toEqual([['jhin'], false]);
  });
  it('si le filtre ne contient rien de ce qu’on tape, montre ce qui correspond ailleurs, et le dit', () => {
    expect(find('jinx', 4)).toEqual([['jinx'], true]);
  });
  it('sans rien taper, ou si rien ne correspond nulle part, ne va pas chercher plus loin', () => {
    expect(find('', 5)).toEqual([[], false]);
    expect(find('zed', 4)).toEqual([[], false]);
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

  it('un autre nom de la chose compte presque autant que son libellé ; le surnom exact passe devant', () => {
    const named = [
      { ...entry('augment', 'Série ionique'), alias: ['Ionic Streak'] },
      { ...entry('item', 'Lame d’infini'), alias: ['Infinity Edge', 'IE'] },
      { ...entry('item', 'Fierté'), alias: ['Pride'] },
    ];
    expect(searchEntries(named, 'ie').map((e) => e.label)[0]).toBe('Lame d’infini');
    expect(searchEntries(named, 'infinity').map((e) => e.label)).toEqual(['Lame d’infini']);
    expect(searchEntries(named, 'edge').map((e) => e.label)).toEqual(['Lame d’infini']);
    expect(searchEntries([...named, entry('item', 'Pridwen')], 'prid').map((e) => e.label)).toEqual(['Pridwen', 'Fierté']);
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
