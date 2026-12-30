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

const SURFACES = ['surface-deep', 'surface-base', 'surface-panel', 'surface-raised', 'surface-hover'];
/** Tout ce qui sert à écrire : encres, liens, moyennes par tier, évolutions, mots colorés des sorts. */
const TEXTS = [
  'ink', 'ink-muted', 'ink-subtle', 'link', 'light-cyan', 'text-s', 'text-a', 'text-b', 'text-c', 'text-d',
  'gain', 'loss', 'text-ad', 'text-ap', 'text-health', 'text-gold',
];

describe('contraste du texte (WCAG AA, 4,5:1 pour le petit texte)', () => {
  it.each(TEXTS)('%s se lit sur tous les fonds', (text) => {
    for (const surface of SURFACES) {
      expect(contrast(resolved[text], resolved[surface]), `${text} sur ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('le texte posé sur le prisme se lit sur chacune de ses couleurs', () => {
    for (const stop of [1, 2, 3, 4, 5]) {
      expect(contrast(resolved['on-prism'], resolved[`prism-${stop}`])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('le chiffre d’une tuile se lit : foncé sur les tons 1 à 4, clair sur les tons 5 à 8', () => {
    for (const tone of [1, 2, 3, 4]) {
      expect(contrast(resolved['on-prism'], resolved[`tone-${tone}`]), `tone-${tone}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const tone of [5, 6, 7, 8]) {
      expect(contrast(resolved.ink, resolved[`tone-${tone}`]), `tone-${tone}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('le signe d’un trait se lit sur chaque palier', () => {
    for (const tier of ['bronze', 'silver', 'unique', 'gold']) {
      expect(contrast(resolved['on-trait'], resolved[`trait-${tier}`]), tier).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('contraste des formes (WCAG 1.4.11, 3:1)', () => {
  it('le contour de focus et les bords de coût ressortent sur chaque fond de page', () => {
    for (const name of ['light-cyan', 'cost-1', 'cost-2', 'cost-3', 'cost-4', 'cost-5']) {
      for (const surface of ['surface-base', 'surface-panel']) {
        expect(contrast(resolved[name], resolved[surface]), `${name} sur ${surface}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('les tons des 4 premières places ressortent ; ceux des 4 dernières restent en retrait mais visibles', () => {
    for (const tone of [1, 2, 3, 4]) {
      expect(contrast(resolved[`tone-${tone}`], resolved['surface-panel'])).toBeGreaterThanOrEqual(3);
    }
    const quiet = [5, 6, 7, 8].map((tone) => contrast(resolved[`tone-${tone}`], resolved['surface-panel']));
    expect(quiet).toEqual([...quiet].sort((a, b) => b - a));
    expect(Math.min(...quiet)).toBeGreaterThanOrEqual(1.5);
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
