import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isActive, NAV_ITEMS, TAB_ITEMS } from '@/components/layout/nav-items';

describe('navigation', () => {
  it('suit les questions du joueur : je joue quoi, j’ai quoi, comment je joue, puis les soutiens', () => {
    expect(NAV_ITEMS.map((i) => i.key)).toEqual(['meta', 'have', 'players', 'stats', 'patch', 'tools']);
  });

  it('garde cinq onglets au plus sur téléphone ; le patch y est rangé avec les outils', () => {
    expect(TAB_ITEMS.map((i) => i.key)).toEqual(['meta', 'have', 'players', 'stats', 'tools']);
  });

  it('ne mène qu’à des pages qui existent', () => {
    for (const { href } of NAV_ITEMS) {
      expect(existsSync(resolve(__dirname, `../src/app/[locale]${href}/page.tsx`)), href).toBe(true);
    }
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
