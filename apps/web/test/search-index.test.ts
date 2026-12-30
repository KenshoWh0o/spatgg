import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import { game } from '@/lib/game';
import { searchEntries } from '@/lib/search';
import { buildSearchIndex } from '@/lib/search-index';

const fr = buildSearchIndex('fr');
const en = buildSearchIndex('en');
const first = (query: string, index = fr) => searchEntries(index, query)[0];

describe('index de la recherche', () => {
  it('contient chaque compo, champion, trait et objet utile, dans les deux langues', () => {
    expect(fr.filter((e) => e.kind === 'comp')).toHaveLength(comps.length);
    expect(fr.filter((e) => e.kind === 'champion')).toHaveLength(game.champions.length);
    expect(fr.length).toBe(en.length);
  });

  it('mène chaque résultat à sa fiche', () => {
    expect(first('jax')).toMatchObject({ kind: 'comp', href: `/meta/${comps.find((c) => c.carry === 'DA_Jax19')!.id}` });
    expect(searchEntries(fr, 'jax').find((e) => e.kind === 'champion')?.href).toBe('/stats/champions/jax');
    expect(first('lance de shojin').href).toBe('/stats/items/spear-of-shojin');
    expect(first('spear of shojin', en).href).toBe('/stats/items/spear-of-shojin');
  });

  it('trouve une compo par ses unités', () => {
    const nasus = searchEntries(fr, 'nasus', 40).filter((e) => e.kind === 'comp');
    expect(nasus.map((e) => e.href)).toContain('/meta/jax-bodyguard');
  });

  it('trouve un augment et l’ouvre dans la bibliothèque', () => {
    const augment = game.augments.find((a) => a.name.fr === 'Diadème de Chorégraphe')!;
    expect(first(augment.name.fr)).toMatchObject({ kind: 'augment', href: '/stats/augments?q=Diad%C3%A8me%20de%20Chor%C3%A9graphe' });
  });

  it('ne donne que des adresses du site', () => {
    for (const entry of [...fr, ...en]) expect(entry.href).toMatch(/^\/(meta|have|players|stats|patch|tools)/);
  });
});
