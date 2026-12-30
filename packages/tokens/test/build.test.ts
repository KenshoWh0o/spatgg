import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTokens, type TokensFile } from '../src/build';

const charte = JSON.parse(
  readFileSync(resolve(__dirname, '../../../docs/tokens.json'), 'utf8'),
) as TokensFile;

const minimal = (extra: Partial<TokensFile> = {}): TokensFile => ({
  name: 'test',
  version: 1,
  color: { tokens: [{ name: 'a', value: '#000000' }] },
  type: { families: { sans: 'Geist' }, groups: [] },
  ...extra,
});

describe('buildTokens avec la vraie charte', () => {
  const { css, resolved } = buildTokens(charte);

  it('écrit chaque couleur de la charte en variable CSS, avec sa valeur exacte', () => {
    for (const token of charte.color.tokens) {
      expect(css).toContain(`--${token.name}: `);
    }
    expect(resolved['surface-base']).toBe('#150C2B');
    expect(css).toContain('--surface-base: #150C2B;');
  });

  it('écrit les espacements, rayons, ombres, flous et tailles de composants', () => {
    expect(resolved['space-5']).toBe('20px');
    expect(resolved['radius-md']).toBe('10px');
    expect(resolved['portrait-md']).toBe('46px');
    expect(resolved['poster-stretch']).toBe('extra-condensed');
    expect(resolved['blur-nav']).toBe('18px');
    expect(resolved['tile-lg']).toBe('52px');
    expect(resolved['touch-target']).toBe('44px');
  });

  it('donne 5 variables par style de texte', () => {
    expect(resolved['type-title-m-size']).toBe('32px');
    expect(resolved['type-title-m-line']).toBe('34px');
    expect(resolved['type-title-m-weight']).toBe('800');
    expect(resolved['type-title-m-tracking']).toBe('0px');
    expect(resolved['type-title-xl-tracking']).toBe('-0.01em');
    expect(css).toContain('--type-title-m: 800 var(--poster-stretch) 32px/34px var(--font-display);');
    expect(resolved['type-title-m']).toBe('800 extra-condensed 32px/34px "Archivo", system-ui, sans-serif');
  });

  it('garde les tailles qui suivent la largeur de l’écran (clamp)', () => {
    expect(css).toContain(
      '--type-title-xl: 900 var(--poster-stretch) clamp(46px, 6.4vw, 92px)/0.9 var(--font-display);',
    );
  });

  it('resserre seulement les styles de l’affiche (le texte à lire garde sa largeur)', () => {
    expect(css).toContain('--type-body: 400 15px/23px var(--font-sans);');
    expect(css).toContain('--type-strong: 600 15px/22px var(--font-sans);');
  });

  it('fabrique le coût 7 uniquement à partir des couleurs de coût existantes', () => {
    expect(css).toContain(
      '--cost-7: linear-gradient(135deg, var(--cost-5), var(--cost-4), var(--cost-3), var(--cost-2));',
    );
    expect(resolved['cost-7']).toBe('linear-gradient(135deg, #FFB627, #B45CFF, #3B8BFF, #2BC48A)');
  });

  it('donne aux paliers de traits les couleurs du jeu : bronze, argent, unique, or, chromatique', () => {
    expect(['trait-bronze', 'trait-silver', 'trait-unique', 'trait-gold'].map((n) => resolved[n])).toEqual([
      '#C08A63',
      '#B5C1D0',
      '#EE8B45',
      '#EFC75E',
    ]);
    expect(resolved['trait-chromatic']).toMatch(/^linear-gradient\(/);
  });

  it('ne laisse aucune référence non résolue', () => {
    for (const value of Object.values(resolved)) expect(value).not.toMatch(/\{[a-z0-9-]+\}/);
  });
});

describe('buildTokens refuse les erreurs', () => {
  it('refuse un token en double', () => {
    const file = minimal({
      color: {
        tokens: [
          { name: 'a', value: '#000' },
          { name: 'a', value: '#fff' },
        ],
      },
    });
    expect(() => buildTokens(file)).toThrow('Token en double');
  });

  it('refuse une référence vers un token inconnu', () => {
    const file = minimal({ color: { tokens: [{ name: 'b', value: '{inconnu}' }] } });
    expect(() => buildTokens(file)).toThrow('« inconnu », qui n\'existe pas');
  });

  it('refuse une largeur de police que le raccourci font ne comprend pas (un pourcentage)', () => {
    const file = minimal({
      type: {
        families: { sans: 'Geist' },
        groups: [
          {
            name: 'G',
            family: 'sans',
            stretch: '72%',
            styles: [{ name: 's', fontSize: '10px', lineHeight: '12px', fontWeight: 400 }],
          },
        ],
      },
    });
    expect(() => buildTokens(file)).toThrow('largeur « 72% »');
  });

  it('refuse une référence circulaire', () => {
    const file = minimal({
      color: {
        tokens: [
          { name: 'x', value: '{y}' },
          { name: 'y', value: '{x}' },
        ],
      },
    });
    expect(() => buildTokens(file)).toThrow('Référence circulaire');
  });
});
