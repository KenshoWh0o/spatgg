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

describe('les ancres s’arrêtent juste sous l’en-tête', () => {
  it('la page réserve déjà la hauteur de l’en-tête : aucune section ne la compte une seconde fois', () => {
    expect(readFileSync(resolve(root, 'styles/global.css'), 'utf8')).toMatch(/scroll-padding-top:\s*var\(--sticky-top\)/);
    const twice = cssFiles(root).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/scroll-margin[a-z-]*:[^;]*--(sticky-top|header-height)[^;]*;/g)].map(
        (m) => `${relative(root, file)} : ${m[0]}`,
      ),
    );
    expect(twice).toEqual([]);
  });
});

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

describe('le style ne se recalcule pas pour rien', () => {
  it('aucune règle ne regarde toute la page depuis <html> ou <body> pour en habiller une partie', () => {
    // « html:has(x) .y » : le navigateur revoit alors les 2 900 éléments de Méta à chaque élément ajouté, 0,2 s sur un téléphone lent.
    const wide = cssFiles(root).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/(?:^|[\s(,])(?:html|body|:root)[^\s,{]*:has\([^{]*\)\)?\s+[^\s,{][^,{]*/gm)].map((m) => `${relative(root, file)} : ${m[0].trim()}`),
    );
    expect(wide).toEqual([]);
  });
});
