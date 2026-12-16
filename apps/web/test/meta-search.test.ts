import { describe, expect, it } from 'vitest';
import { matchesWords, searchRules, searchWords } from '@/lib/meta-search';

describe('recherche de la page Méta', () => {
  it('découpe la saisie en mots sans accents ni majuscules', () => {
    expect(searchWords('  Kâyle   JAZZ ')).toEqual(['kayle', 'jazz']);
    expect(searchWords('   ')).toEqual([]);
  });

  it('garde une ligne qui contient tous les mots, même en partie', () => {
    expect(matchesWords('jazz smeech kayle', ['kay', 'jazz'])).toBe(true);
    expect(matchesWords('jazz smeech kayle', ['kayle', 'zed'])).toBe(false);
    expect(matchesWords('jazz smeech kayle', [])).toBe(true);
  });

  it('sans mot, aucune règle', () => {
    expect(searchRules([], ['reroll'])).toBe('');
  });

  it('masque les lignes sans tous les mots, puis les tiers restés vides, style coché compris', () => {
    const css = searchRules(['kayle', 'jazz'], ['reroll']);
    expect(css).toContain('[data-search]:not([data-search*="kayle"][data-search*="jazz"])');
    expect(css).toContain('[data-group]:not(:has([data-search*="kayle"][data-search*="jazz"]))');
    expect(css).toContain(
      ':root:has(input[name="style"][value="reroll"]:checked) [data-group]:not(:has([data-style="reroll"][data-search*="kayle"][data-search*="jazz"]))',
    );
  });

  it('échappe tout ce qui n’est ni lettre ni chiffre : la saisie ne sort jamais de sa chaîne CSS', () => {
    const css = searchRules(['k/da"]{}\\'], []);
    expect(css).toContain('[data-search*="k\\2f da\\22 \\5d \\7b \\7d \\5c "]');
    const values = [...css.matchAll(/\*="((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) expect(value).not.toMatch(/(^|[^\\])["{}\]]/);
  });
});
