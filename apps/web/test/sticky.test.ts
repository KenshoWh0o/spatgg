import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * L'en-tête du site est collant : tout autre élément collant doit se caler dessous
 * (--sticky-top, ou --header-height pour un bandeau collé à l'en-tête), sinon il glisse sous le verre.
 */
const root = resolve(__dirname, '../src');

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

/** Blocs de déclarations les plus internes (le contenu d'une règle, même dans un @media). */
const blocks = (css: string) => [...css.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]);

describe('les éléments collants restent sous l’en-tête collant', () => {
  // L'en-tête lui-même est collé tout en haut (top: 0) : c'est la référence des autres.
  const header = resolve(root, 'components/layout/SiteHeader.module.css');
  const rules = cssFiles(root)
    .filter((file) => file !== header)
    .flatMap((file) =>
      blocks(readFileSync(file, 'utf8'))
        .filter((block) => /position:\s*sticky/.test(block))
        .map((block) => ({ file: relative(root, file), block })),
    );

  it('trouve des éléments collants à vérifier', () => {
    expect(rules.length).toBeGreaterThan(0);
  });

  for (const [i, { file, block }] of rules.entries()) {
    it(`${file} (règle ${i + 1})`, () => {
      // Un élément collé au bas de la fenêtre ne passe jamais sous l'en-tête.
      expect(block).toMatch(/top:\s*var\(--(sticky-top|header-height)\)|bottom:\s*(calc\()?var\(--/);
    });
  }
});
