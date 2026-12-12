import { describe, expect, it } from 'vitest';
import { isActive, TAB_ITEMS, TOP_ITEMS } from '@/components/layout/nav-items';

describe('navigation', () => {
  it('a les 4 onglets du cahier des charges', () => {
    expect(TAB_ITEMS.map((i) => i.key)).toEqual(['meta', 'stats', 'profile', 'emblems']);
    expect(TOP_ITEMS.map((i) => i.key)).toContain('tools');
  });

  it('n’allume l’accueil que sur la racine', () => {
    expect(isActive('/', '/')).toBe(true);
    expect(isActive('/meta', '/')).toBe(false);
  });

  it('allume un onglet sur ses sous-pages, pas sur un préfixe voisin', () => {
    expect(isActive('/tools/planner', '/tools')).toBe(true);
    expect(isActive('/tools', '/tools')).toBe(true);
    expect(isActive('/toolsx', '/tools')).toBe(false);
  });
});
