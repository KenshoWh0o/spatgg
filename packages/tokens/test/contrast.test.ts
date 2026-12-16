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
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const INKS = ['ink', 'ink-soft', 'ink-muted', 'ink-subtle', 'ink-faint'];
const SURFACES = ['surface-base', 'surface-hero', 'surface-panel', 'surface-raised'];

describe('contraste du texte (WCAG AA, 4,5:1 pour le petit texte)', () => {
  for (const ink of INKS) {
    for (const surface of SURFACES) {
      it(`${ink} sur ${surface}`, () => {
        expect(resolved[ink], ink).toMatch(/^#[0-9A-F]{6}$/i);
        expect(resolved[surface], surface).toMatch(/^#[0-9A-F]{6}$/i);
        expect(contrast(resolved[ink], resolved[surface])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
