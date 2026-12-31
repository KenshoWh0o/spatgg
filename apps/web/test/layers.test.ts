import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Qui l'emporte quand deux règles se contredisent : la page, puis la pièce commune, puis les réglages de base. Une feuille
 * rangée hors de sa couche rendrait la décision à l'ordre des feuilles, qui change d'une construction à l'autre.
 */
const root = resolve(__dirname, '../src');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : entry.name.endsWith('.css') ? [path] : [];
  });
const PIECES = /^components\/(ui|stage|icons)\//;
const sheets = files(root).map((path) => ({ name: relative(root, path), css: readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') }));
/** Vrai si toute la feuille tient dans une seule couche : aucune règle à la marge, donc aucune accolade en début de ligne. */
const whole = (css: string, layer: string) => css.trim().startsWith(`@layer ${layer} {`) && css.trim().split('\n').filter((line) => /^\S/.test(line)).length === 2;

describe('les couches de style', () => {
  it('une pièce commune est tout entière dans sa couche', () => {
    const pieces = sheets.filter(({ name }) => PIECES.test(name));
    expect(pieces.length).toBeGreaterThan(20);
    expect(pieces.filter(({ css }) => !whole(css, 'pieces')).map(({ name }) => name)).toEqual([]);
  });

  it('une page n’est dans aucune couche : elle a toujours le dernier mot', () => {
    expect(sheets.filter(({ name, css }) => !PIECES.test(name) && name !== 'styles/global.css' && css.includes('@layer')).map(({ name }) => name)).toEqual([]);
  });

  it('les réglages de base disent l’ordre avant tout le reste, et la page les charge en premier', () => {
    const { css } = sheets.find(({ name }) => name === 'styles/global.css')!;
    expect(css.trim()).toMatch(/^@layer base, pieces;\s+@import '@spatgg\/tokens\/tokens\.css';\s+@layer base \{/);
    const layout = readFileSync(join(root, 'app/[locale]/layout.tsx'), 'utf8');
    expect(/^import .*$/m.exec(layout)?.[0]).toBe("import '@/styles/global.css';");
  });
});
