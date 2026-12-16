import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Archivo (police des titres et des chiffres) s'affiche resserrée grâce à font-stretch. Les styles de
 * texte du groupe Display l'incluent déjà dans leur raccourci font ; une règle qui choisit la police
 * à la main (font-family) doit aussi demander la largeur, sinon le texte sort en largeur normale.
 */
const root = resolve(__dirname, '../src');

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

describe('la police des titres est resserrée partout où elle est choisie à la main', () => {
  const files = cssFiles(root)
    .map((file) => ({ file, css: readFileSync(file, 'utf8') }))
    .filter(({ css }) => count(css, /font-family:\s*var\(--font-display\)/g) > 0);

  it('trouve des règles à vérifier', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const { file, css } of files) {
    it(relative(root, file), () => {
      expect(count(css, /font-stretch:\s*var\(--display-stretch\)/g)).toBe(
        count(css, /font-family:\s*var\(--font-display\)/g),
      );
    });
  }
});
