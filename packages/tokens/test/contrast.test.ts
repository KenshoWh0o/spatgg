import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTokens, type TokensFile } from '../src/build';

const charte = JSON.parse(readFileSync(resolve(__dirname, '../../../docs/tokens.json'), 'utf8')) as TokensFile;
const { resolved } = buildTokens(charte);

/** Luminance relative WCAG 2.x d'une couleur #RRGGBB. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  expect(a).toMatch(/^#[0-9A-F]{6}$/i);
  expect(b).toMatch(/^#[0-9A-F]{6}$/i);
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ['surface-base', 'surface-panel', 'surface-raised', 'surface-hover', 'surface-float'];
/** Tout ce qui sert à écrire : encres, ce qui se clique, le meilleur, les évolutions, les mots colorés des sorts. */
const TEXTS = ['ink', 'ink-muted', 'ink-subtle', 'accent', 'accent-hover', 'best', 'gain', 'loss', 'text-ad', 'text-ap', 'text-health', 'text-gold'];

describe('contraste du texte (WCAG AA, 4,5:1 pour le petit texte)', () => {
  it.each(TEXTS)('%s se lit sur tous les fonds', (text) => {
    for (const surface of SURFACES) {
      expect(contrast(resolved[text], resolved[surface]), `${text} sur ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('ce qui est choisi se lit sur son fond teinté', () => {
    expect(contrast(resolved.accent, resolved.chosen)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(resolved.ink, resolved.chosen)).toBeGreaterThanOrEqual(4.5);
  });

  it('le texte foncé se lit sur la lavande, l’or, le vert et le gris clair', () => {
    for (const fond of ['accent', 'accent-hover', 'best', 'gain', 'tier-a']) {
      expect(contrast(resolved['on-accent'], resolved[fond]), fond).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('la lettre d’un tier et le chiffre d’une place se lisent', () => {
    for (const fond of ['tier-b', 'tier-c', 'place-low']) {
      expect(contrast(resolved.ink, resolved[fond]), fond).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('le signe d’un trait se lit sur chaque palier', () => {
    for (const tier of ['bronze', 'silver', 'unique', 'gold']) {
      expect(contrast(resolved['on-accent'], resolved[`trait-${tier}`]), tier).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('contraste des formes (WCAG 1.4.11, 3:1)', () => {
  it('le contour de focus, les bords de coût, les rangs et les paliers ressortent sur chaque fond de page', () => {
    const shapes = charte.color.tokens.map((token) => token.name).filter((name) => /^(accent$|line-field$|star$|cost-[1-5]$|rank-|trait-(?!chromatic))/.test(name));
    expect(shapes.length).toBeGreaterThan(18);
    for (const name of shapes) {
      for (const surface of ['surface-base', 'surface-panel']) {
        expect(contrast(resolved[name], resolved[surface]), `${name} sur ${surface}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('tailles', () => {
  it('aucun texte sous 12 px', () => {
    for (const [name, value] of Object.entries(resolved)) {
      if (!/^type-.*-size$/.test(name)) continue;
      const smallest = Math.min(...[...value.matchAll(/([\d.]+)px/g)].map((m) => Number(m[1])));
      expect(smallest, name).toBeGreaterThanOrEqual(12);
    }
  });
});
