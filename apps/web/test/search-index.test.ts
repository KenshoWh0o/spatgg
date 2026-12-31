import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import { game } from '@/lib/game';
import { searchEntries } from '@/lib/search';
import { buildSearchIndex } from '@/lib/search-index';
import { TOOLS } from '@/lib/tools';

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

  it('sur la page en français, le nom anglais mène aussi à la chose', () => {
    expect(first('spear of shojin').href).toBe('/stats/items/spear-of-shojin');
    expect(first('bodyguard')).toMatchObject({ label: 'Garde du corps' });
    const loan = game.augments.find((a) => a.name.en === 'Advanced Loan')!;
    expect(first('advanced loan')).toMatchObject({ kind: 'augment', label: loan.name.fr });
  });

  it('les initiales que disent les joueurs mènent à l’objet, dans les deux langues', () => {
    for (const index of [fr, en]) {
      for (const [said, slug] of [['IE', 'infinity-edge'], ['HoJ', 'hand-of-justice'], ['LW', 'last-whisper'], ['JG', 'jeweled-gauntlet'], ['EoN', 'edge-of-night'], ['BT', 'bloodthirster'], ['QSS', 'quicksilver']]) {
        expect(first(said, index).href, said).toBe(`/stats/items/${slug}`);
      }
    }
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
    for (const entry of [...fr, ...en]) expect(entry.href).toMatch(/^\/(meta|players|stats|patch|tools|about)/);
  });
});

describe('les pages dans la recherche', () => {
  const pages = buildSearchIndex('fr').filter((entry) => entry.kind === 'page');
  const found = (text: string) => searchEntries(buildSearchIndex('fr'), text).filter((entry) => entry.kind === 'page').map((entry) => entry.href);

  it('se trouvent aussi par ce qu’on y fait', () => {
    expect(found("j'ai quoi")).toEqual(['/meta?c=']);
    expect(found('chances')).toContain('/tools/reroll');
    expect(found('copier code')).toContain('/tools/planner');
  });

  it('toutes les pages du site qui ont une adresse fixe, sauf l’accueil et les catégories de Stats', () => {
    expect(pages.map((page) => page.href).sort()).toEqual(
      ['/about', '/meta', '/meta?c=', '/patch', '/players', '/stats', ...TOOLS.map((tool) => tool.href)].sort(),
    );
  });

  it('se trouvent par leur nom', () => {
    expect(found('vie privée')).toContain('/about');
    expect(found('déblocages')).toContain('/tools/unlocks');
    // « Outils » n'est pas une page : le mot mène aux cinq.
    expect(found('outils').sort()).toEqual(TOOLS.map((tool) => tool.href).sort());
    // « Mes objets » n'est pas une page : l'entrée ouvre son panneau dans Méta.
    expect(found('mes objets')).toContain('/meta?c=');
  });
});
