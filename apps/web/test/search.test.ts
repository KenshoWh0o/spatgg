import { describe, expect, it } from 'vitest';
import { matchesSearch, normalizeSearch } from '../src/lib/search';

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
