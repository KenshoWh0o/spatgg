import { describe, expect, it } from 'vitest';
import { isActive, TAB_ITEMS, TOP_ITEMS } from '@/components/layout/nav-items';

describe('navigation', () => {
  it('a 4 onglets en bas sur mobile : Méta, Stats, Emblèmes, Outils', () => {
    expect(TAB_ITEMS.map((i) => i.key)).toEqual(['meta', 'stats', 'emblems', 'tools']);
    expect(TAB_ITEMS.find((i) => i.key === 'tools')).toEqual({
      key: 'tools',
      href: '/tools/planner',
      icon: 'planner',
      match: '/tools',
    });
  });

  it("met l'accueil en tête de la barre du haut, puis les mêmes onglets", () => {
    expect(TOP_ITEMS.map((i) => i.key)).toEqual(['home', 'meta', 'stats', 'emblems', 'tools']);
  });

  it("ne propose plus le profil tant qu'il n'existe pas", () => {
    expect([...TAB_ITEMS, ...TOP_ITEMS].some((i) => i.match === '/profile')).toBe(false);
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
