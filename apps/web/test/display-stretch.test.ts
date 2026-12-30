import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Archivo (police des titres et des chiffres) n'est belle ici que resserrée : sa largeur fait partie des styles
 * de texte de la charte (font: var(--type-…)). Une règle qui choisirait la police à la main l'oublierait.
 */
const root = resolve(__dirname, '../src');

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

describe('la police des titres passe toujours par les styles de la charte', () => {
  for (const file of cssFiles(root)) {
    it(relative(root, file), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(/font-family:\s*var\(--font-display\)/);
    });
  }
});
