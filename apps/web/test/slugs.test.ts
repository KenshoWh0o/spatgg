import { describe, expect, it } from 'vitest';
import { game } from '@/lib/game';
import { hrefOf, itemBySlug, itemHref, traitBySlug, traitHref, unitBySlug, unitHref } from '@/lib/slugs';

describe('adresses des fiches', () => {
  it('sont en anglais, lisibles, sans accent ni signe', () => {
    expect(unitHref('DA_Jax19')).toBe('/stats/champions/jax');
    expect(unitHref('DA_KSante19')).toBe('/stats/champions/ksante');
    expect(itemHref('DA_SpearOfShojin')).toBe('/stats/items/spear-of-shojin');
    expect(traitHref('DA_Jazz19')).toBe('/stats/traits/jazz');
  });

  it('distinguent les deux Akali', () => {
    const akali = game.champions.filter((c) => c.id.includes('Akali')).map((c) => unitHref(c.id));
    expect(new Set(akali).size).toBe(akali.length);
    expect(akali).toContain('/stats/champions/akali-true-damage');
  });

  it('sont toutes différentes et mènent au bon élément', () => {
    for (const c of game.champions) expect(unitBySlug.get(unitHref(c.id).split('/').pop()!)?.id).toBe(c.id);
    for (const i of game.items) expect(itemBySlug.get(itemHref(i.id).split('/').pop()!)?.id).toBe(i.id);
    for (const t of game.traits) expect(traitBySlug.get(traitHref(t.id).split('/').pop()!)?.id).toBe(t.id);
  });

  it('se trouvent aussi depuis une référence « type:identifiant »', () => {
    expect(hrefOf('unit:DA_Jax19')).toBe('/stats/champions/jax');
    expect(hrefOf('item:DA_SpearOfShojin')).toBe('/stats/items/spear-of-shojin');
    expect(hrefOf('trait:DA_Jazz19')).toBe('/stats/traits/jazz');
    expect(hrefOf('unit:DA_Inconnu')).toBeNull();
  });
});
