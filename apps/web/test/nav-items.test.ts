import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { activeIndex, isActive, keepsPlace, NAV_ITEMS } from '@/components/layout/nav-items';
import { TOOLS } from '@/lib/tools';

describe('navigation', () => {
  it('a cinq entrées, dans le même ordre en haut sur ordinateur et en bas au téléphone', () => {
    expect(NAV_ITEMS.map((i) => i.key)).toEqual(['meta', 'stats', 'players', 'patch', 'tools']);
  });

  it('sait quelle entrée éclairer, et n’éclaire rien sur l’accueil', () => {
    expect(activeIndex('/meta/jax-bodyguard')).toBe(0);
    expect(activeIndex('/patch/19.3')).toBe(3);
    expect(activeIndex('/')).toBe(-1);
    expect(activeIndex(null)).toBe(-1);
  });

  it('ne mène qu’à des pages qui existent', () => {
    for (const { href } of NAV_ITEMS) {
      expect(existsSync(resolve(__dirname, `../src/app/[locale]${href}/page.tsx`)), href).toBe(true);
    }
  });

  it('ouvre Outils sur le premier outil, et le reste allumé sur les cinq', () => {
    expect(NAV_ITEMS[4].href).toBe(TOOLS[0].href);
    for (const { href } of TOOLS) expect(activeIndex(href), href).toBe(4);
  });

  it('laisse une liste reprendre sa place quand on y revient depuis une de ses fiches, et seulement elle', () => {
    expect(keepsPlace('/meta/jax-bodyguard', '/meta')).toBe(true);
    expect(keepsPlace('/stats/champions/jax', '/stats')).toBe(true);
    expect(keepsPlace('/meta/jax-bodyguard', '/stats')).toBe(false);
    expect(keepsPlace('/stats/items/shojin', '/stats')).toBe(false);
    expect(keepsPlace('/stats/items', '/stats')).toBe(false);
    expect(keepsPlace('/stats', '/toString')).toBe(false);
    expect(keepsPlace('/meta', '/meta')).toBe(false);
    expect(keepsPlace('/patch', '/meta')).toBe(false);
    expect(keepsPlace(null, '/meta')).toBe(false);
  });

  it('allume un onglet sur ses sous-pages, pas sur un préfixe voisin', () => {
    expect(isActive('/tools/planner', '/tools')).toBe(true);
    expect(isActive('/tools', '/tools')).toBe(true);
    expect(isActive('/toolsx', '/tools')).toBe(false);
    expect(isActive('/', '/meta')).toBe(false);
    // Adresse pas encore connue (page faite à la demande) : rien n'est allumé.
    expect(isActive(null, '/players')).toBe(false);
  });
});
