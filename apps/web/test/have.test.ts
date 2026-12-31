import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import {
  add,
  askedTab,
  bestAims,
  bestSlams,
  byHolder,
  craft,
  craftable,
  EMPTY,
  emblemEffect,
  findThings,
  fitComps,
  LIMITS,
  make,
  rankWith,
  readHave,
  remove,
  slams,
  soon,
  writeHave,
  type Have,
  type HaveComp,
  type HaveData,
} from '@/lib/have';
import { haveData, haveLink } from '@/lib/have-data';

/*
 * Un petit jeu inventé : trois composants (épée, larme, arc), une spatule, quatre objets, deux emblèmes, trois compos.
 * Les règles se lisent dessus sans dépendre des chiffres du patch.
 */
const item = (kind: HaveData['items'][string]['kind'], recipe?: [string, string], trait?: string) => ({ name: '', icon: '', kind, recipe, trait });
const comp = (id: string, prudent: number, over: Partial<HaveComp>): HaveComp => ({
  id,
  avg: prudent,
  prudent,
  carry: 'Ahri',
  items: {},
  units: {},
  usual: {},
  ...over,
});
const DATA: HaveData = {
  items: {
    Sword: item('component'),
    Tear: item('component'),
    Bow: item('component'),
    Spatula: item('component'),
    Shojin: item('standard', ['Sword', 'Tear']),
    Titan: item('standard', ['Bow', 'Sword']),
    Blue: item('standard', ['Tear', 'Tear']),
    Runaan: item('standard', ['Bow', 'Bow']),
    PopEmblem: item('emblem', ['Spatula', 'Sword'], 'Pop'),
    RockEmblem: item('emblem', undefined, 'Rock'),
    Relic: item('artifact'),
    ShinyBlue: { ...item('radiant'), base: 'Blue' },
    Crown: { ...item('standard', ['Spatula', 'Spatula']), gain: 0.5 },
  },
  units: { Ahri: { name: 'Ahri', icon: '', cost: 4 }, Jax: { name: 'Jax', icon: '', cost: 2 }, Vi: { name: 'Vi', icon: '', cost: 4 } },
  traits: { Pop: { name: 'Pop', icon: '' }, Rock: { name: 'Rock', icon: '' } },
  comps: [
    comp('jax', 4.2, {
      carry: 'Jax',
      items: { Shojin: [0.9, 'Jax', 0.09], Titan: [0.8, 'Jax', 0.08], PopEmblem: [0.1, 'Vi', 0.4] },
      units: { Jax: 1, Vi: 0.5 },
      usual: { Pop: 2 },
    }),
    comp('ahri', 4.3, {
      items: { Blue: [0.7, 'Ahri', 0.07], Shojin: [0.3, 'Ahri', 0.03], RockEmblem: [0.1, 'Ahri', 0.2] },
      units: { Ahri: 1, Jax: 0.1 },
    }),
    comp('ashe', 4.4, { items: { Runaan: [0.9, 'Ahri', 0.09], Titan: [0.1, 'Ahri', 0.01] } }),
  ],
  sets: {
    PopEmblem: { prior: -0.2, comps: { jax: [40, 3.6, -0.6, ['Vi'], [4]], ahri: [10, 5, 0.4, ['Ahri'], [0]] } },
    RockEmblem: { prior: -0.1, comps: { ahri: [200, 4, -0.3, ['Ahri'], [3]], jax: [40, 4.5, 0.2, ['Jax'], [0]] } },
    'PopEmblem+PopEmblem': { prior: -0.24, comps: { jax: [12, 3, -0.8, ['Vi', 'Jax'], [4, 4]] } },
    'PopEmblem+RockEmblem': { prior: -0.3, comps: { ahri: [8, 3, -0.5, ['Ahri', 'Ahri'], [2, 3]] } },
  },
};
const have = (over: Partial<Have>): Have => ({ ...EMPTY, ...over });
const wants = (id: string) => DATA.comps.find((c) => c.id === id)!;

describe('ce que j’ai : l’adresse', () => {
  it('lit les composants (plusieurs fois le même), objets, emblèmes et champions, et ignore le reste', () => {
    const read = readHave(new URLSearchParams('c=Tear,Tear,Sword,Nope&i=Relic&e=PopEmblem&u=Jax,Garen'), DATA);
    expect(read).toEqual({ components: ['Tear', 'Tear', 'Sword'], items: ['Relic'], emblems: ['PopEmblem'], units: ['Jax'] });
    // Un emblème rangé avec les objets, un composant rangé avec les champions : rien ne passe.
    expect(readHave(new URLSearchParams('i=PopEmblem&u=Tear&c=Shojin'), DATA)).toEqual(EMPTY);
  });
  it('s’écrit et se relit sans rien perdre ; vide, elle disparaît', () => {
    const mine = have({ components: ['Tear', 'Sword', 'Tear'], emblems: ['PopEmblem', 'RockEmblem'], units: ['Jax'], items: ['Relic'] });
    expect(readHave(new URLSearchParams(writeHave(mine)), DATA)).toEqual(mine);
    expect(writeHave(EMPTY)).toBe('');
  });
  it('raccourcit les identifiants du jeu', () => {
    const real = haveData('fr');
    const text = writeHave(have({ components: ['DA_Component_BFSword'], units: ['DA_Jax19'] }));
    expect(text).toBe('c=BFSword&u=Jax19');
    expect(readHave(new URLSearchParams(text), real)).toEqual(have({ components: ['DA_Component_BFSword'], units: ['DA_Jax19'] }));
  });
  it('ajoute et retire, dans la limite de ce qu’on peut tenir', () => {
    expect(add(EMPTY, 'Tear', DATA).components).toEqual(['Tear']);
    expect(add(have({ units: ['Jax'] }), 'Jax', DATA).units).toEqual(['Jax']);
    let full = EMPTY;
    for (let i = 0; i < 20; i++) full = add(add(full, 'Tear', DATA), 'PopEmblem', DATA);
    expect(full.components).toHaveLength(LIMITS.components);
    expect(full.emblems).toHaveLength(LIMITS.emblems);
    expect(LIMITS.emblems).toBe(4);
    expect(remove(have({ components: ['Tear', 'Sword', 'Tear'] }), 'Tear').components).toEqual(['Sword', 'Tear']);
  });
});

describe('l’adresse ouvre le panneau', () => {
  it.each([
    ['', null],
    ['x=1', null],
    ['c=', 'components'],
    ['e=', 'emblems'],
    ['e=PopEmblem', 'emblems'],
    ['c=Tear&e=PopEmblem', 'components'],
    ['u=Jax', 'components'],
    ['i=Relic', 'components'],
  ])('« %s » demande l’onglet %s', (search, tab) => {
    expect(askedTab(new URLSearchParams(search))).toBe(tab);
  });
});

describe('le nom court d’un composant', () => {
  it.each(['fr', 'en'])('est celui que disent les joueurs, et se retrouve dans le nom complet (%s)', (locale) => {
    const components = Object.values(haveData(locale).items).filter((i) => i.kind === 'component');
    expect(components).toHaveLength(10);
    for (const { name, short } of components) {
      expect(name).toContain(short);
      expect(short!.length).toBeLessThanOrEqual(9);
    }
  });
  it('n’existe que pour les composants', () => {
    expect(Object.values(haveData('fr').items).filter((i) => i.short && i.kind !== 'component')).toEqual([]);
  });
});

describe('ouvrir l’outil depuis une fiche', () => {
  it('avec la chose déjà en main', () => {
    expect(haveLink('DA_Component_TearOfTheGoddess', 'fr')).toEqual({ href: '/meta?c=TearOfTheGoddess', name: 'Larme de la déesse' });
    expect(haveLink('DA_Jhin19', 'fr')).toEqual({ href: '/meta?u=Jhin19', name: 'Jhin' });
  });
  it('sans lien si l’outil ne la propose pas', () => {
    expect(haveLink('DA_Inconnu', 'fr')).toBeNull();
  });
});

describe('ajouter en tapant', () => {
  const real = haveData('fr');
  const names = (query: string) => findThings(query, real).map((id) => real.items[id]?.name ?? real.units[id].name);
  it('trouve par le début du nom, sans accent ni majuscule ; les composants passent d’abord', () => {
    expect(names('larme')[0]).toBe('Larme de la déesse');
    expect(names('JAX')).toEqual(['Jax']);
    expect(names('hitmaker')[0]).toBe('Emblème de Hitmaker');
    expect(names('shojin')[0]).toBe('Lance de Shojin');
  });
  it('trouve aussi par le nom anglais, celui que beaucoup de joueurs disent', () => {
    expect(names('tear')[0]).toBe('Larme de la déesse');
    expect(names('bow')[0]).toBe('Arc courbe');
    expect(names('IE')[0]).toBe('Lame d’infini'.replace('’', "'"));
    expect(names('qss')[0]).toBe('Mercure');
  });
  it('ne propose rien pour une recherche vide ou inconnue', () => {
    expect(names(' ')).toEqual([]);
    expect(names('zzz')).toEqual([]);
  });
});

describe('fabriquer un objet proposé', () => {
  it('retire ses deux composants et garde l’objet fini', () => {
    expect(make(have({ components: ['Tear', 'Sword', 'Tear'] }), 'Shojin', DATA)).toEqual(have({ components: ['Tear'], items: ['Shojin'] }));
    expect(make(have({ components: ['Spatula', 'Sword'] }), 'PopEmblem', DATA)).toEqual(have({ emblems: ['PopEmblem'] }));
  });
  it('sans les composants, l’objet s’ajoute simplement', () => {
    expect(make(have({ components: ['Tear'] }), 'Shojin', DATA)).toEqual(have({ components: ['Tear'], items: ['Shojin'] }));
  });
});

describe('ce que je peux fabriquer', () => {
  it('donne chaque objet possible une fois', () => {
    expect(craftable(['Sword', 'Tear', 'Bow'], DATA).sort()).toEqual(['Shojin', 'Titan']);
    expect(craftable(['Tear', 'Tear'], DATA)).toEqual(['Blue']);
    expect(craftable(['Tear'], DATA)).toEqual([]);
  });
  it('choisit les objets qui servent le plus à la compo, sans réutiliser un composant', () => {
    // Épée, larme, arc : Shojin (0,9) passe avant Titan (0,8), et l’arc attend une épée pour Titan.
    expect(craft(['Bow', 'Tear', 'Sword'], wants('jax'), DATA)).toEqual({
      builds: [{ item: 'Shojin', holder: 'Jax', freq: 0.9 }],
      waiting: [{ component: 'Bow', missing: 'Sword', item: 'Titan', holder: 'Jax', freq: 0.8 }],
      gain: 0.09,
    });
    // Deux épées : les deux objets.
    const both = craft(['Bow', 'Tear', 'Sword', 'Sword'], wants('jax'), DATA);
    expect(both.builds.map((b) => b.item).sort()).toEqual(['Shojin', 'Titan']);
    expect(both.gain).toBeCloseTo(0.17);
  });
  it('ne fabrique pas deux fois le même objet pour le même porteur, et laisse de côté ce qui ne sert pas', () => {
    const made = craft(['Sword', 'Sword', 'Tear', 'Tear', 'Bow'], wants('ahri'), DATA);
    expect(made.builds.map((b) => b.item)).toEqual(['Blue']);
    expect(made.waiting).toEqual([{ component: 'Sword', missing: 'Tear', item: 'Shojin', holder: 'Ahri', freq: 0.3 }]);
  });
  it('un objet rare dans la compo ne vaut pas la peine : mieux vaut attendre', () => {
    // Titan n’est que sur 10 % des plateaux d’Ashe.
    expect(craft(['Bow', 'Sword'], wants('ashe'), DATA)).toEqual({
      builds: [],
      waiting: [{ component: 'Bow', missing: 'Bow', item: 'Runaan', holder: 'Ahri', freq: 0.9 }],
      gain: 0,
    });
  });
  it('les objets du Tacticien servent partout, sur un porteur de la compo', () => {
    expect(craft(['Spatula', 'Spatula'], wants('ashe'), DATA)).toMatchObject({ builds: [{ item: 'Crown', holder: 'Ahri' }], gain: 0.5 });
  });
  it('une spatule seule attend le composant de son meilleur emblème, pas une deuxième spatule', () => {
    expect(craft(['Spatula'], wants('jax'), DATA).waiting).toEqual([{ component: 'Spatula', missing: 'Sword', item: 'PopEmblem', holder: 'Vi', freq: 0.1 }]);
    expect(craft(['Spatula'], wants('ashe'), DATA)).toEqual({ builds: [], waiting: [], gain: 0 });
  });
  it('ne refait pas un objet qu’on a déjà, même en version radieuse', () => {
    const { made } = fitComps(have({ items: ['ShinyBlue'], components: ['Tear', 'Tear', 'Sword'] }), DATA).fits.find((f) => f.comp.id === 'ahri')!;
    expect(made.builds).toEqual([{ item: 'Shojin', holder: 'Ahri', freq: 0.3 }]);
  });
  it('préfère un emblème qui rapporte plus que l’objet courant', () => {
    expect(craft(['Spatula', 'Sword', 'Tear'], wants('jax'), DATA).builds).toEqual([{ item: 'PopEmblem', holder: 'Vi', freq: 0.1 }]);
  });
});

describe('effet d’un emblème dans une compo', () => {
  it('ramène un petit échantillon vers l’effet habituel de l’emblème', () => {
    // 40 plateaux à −0,6, et 120 plateaux fictifs à l’effet habituel (−0,2) : −0,3.
    expect(emblemEffect(['PopEmblem'], 'jax', DATA)).toMatchObject({ basis: 'exact', n: 40, avg: 3.6, delta: -0.6, placed: [{ emblem: 'PopEmblem', holder: 'Vi', reached: 4 }] });
    expect(emblemEffect(['PopEmblem'], 'jax', DATA)!.gain).toBeCloseTo(0.3);
  });
  it('plusieurs emblèmes : la combinaison exacte si elle a été vue, sinon chacun à part, et on le dit', () => {
    const exact = emblemEffect(['RockEmblem', 'PopEmblem'], 'ahri', DATA)!;
    expect(exact).toMatchObject({ basis: 'exact', n: 8, avg: 3 });
    expect(exact.placed.map((p) => [p.emblem, p.reached])).toEqual([
      ['PopEmblem', 2],
      ['RockEmblem', 3],
    ]);
    // Jamais vus ensemble chez Jax : 0,3 pour l’un, 0,025 pour l’autre, et 60 % de la somme.
    const parts = emblemEffect(['RockEmblem', 'PopEmblem'], 'jax', DATA)!;
    expect(parts).toMatchObject({ basis: 'parts', n: null, avg: null, delta: null, unseen: [] });
    expect(parts.parts).toHaveLength(2);
    expect(parts.gain).toBeCloseTo(0.6 * (0.3 + 0.025));
  });
  it('un emblème jamais vu dans la compo est nommé, et ne compte pas', () => {
    const rare = { sets: { PopEmblem: DATA.sets.PopEmblem } };
    const effect = emblemEffect(['RockEmblem', 'PopEmblem'], 'jax', rare)!;
    expect(effect.unseen).toEqual(['RockEmblem']);
    expect(effect.placed).toEqual([{ emblem: 'PopEmblem', holder: 'Vi', reached: 4 }]);
    expect(effect.gain).toBeCloseTo(0.3);
  });
  it('le même emblème en double : mesuré s’il a été vu ainsi, sinon le deuxième ne compte pas', () => {
    expect(emblemEffect(['PopEmblem', 'PopEmblem'], 'jax', DATA)).toMatchObject({ basis: 'exact', n: 12, placed: [{ holder: 'Vi' }, { holder: 'Jax' }] });
    const once = emblemEffect(['PopEmblem', 'PopEmblem'], 'ahri', DATA)!;
    expect(once).toMatchObject({ basis: 'parts', unseen: ['PopEmblem'] });
    expect(once.placed).toHaveLength(1);
    expect(once.gain).toBeCloseTo(emblemEffect(['PopEmblem'], 'ahri', DATA)!.gain);
  });
  it('null quand aucun de ces emblèmes n’a été vu dans la compo', () => {
    expect(emblemEffect(['PopEmblem'], 'ashe', DATA)).toBeNull();
  });
});

describe('compos classées', () => {
  it('sans rien : toutes les compos, de la meilleure place moyenne à la moins bonne', () => {
    const { fits, others } = fitComps(EMPTY, DATA);
    expect(fits.map((f) => f.comp.id)).toEqual(['jax', 'ahri', 'ashe']);
    expect(others).toEqual([]);
  });
  it('des composants déplacent les compos proches, pas les compos loin derrière', () => {
    // Deux larmes : Buff bleu pour Ahri (0,07) ne suffit pas à rattraper 0,1 place.
    expect(fitComps(have({ components: ['Tear', 'Tear'] }), DATA).fits.map((f) => f.comp.id)).toEqual(['jax', 'ahri', 'ashe']);
    const close = { ...DATA, comps: [wants('jax'), { ...wants('ahri'), prudent: 4.25 }] };
    expect(fitComps(have({ components: ['Tear', 'Tear'] }), close).fits[0].comp.id).toBe('ahri');
  });
  it('un champion choisi : les compos qui le jouent d’abord, les autres à part', () => {
    const { fits, others } = fitComps(have({ units: ['Ahri'] }), DATA);
    expect(fits.map((f) => f.comp.id)).toEqual(['ahri']);
    expect(fits[0].units).toEqual(['Ahri']);
    expect(others.map((f) => f.comp.id)).toEqual(['jax', 'ashe']);
    // Joué dans 10 % des plateaux seulement : ce n’est pas une raison de la proposer.
    expect(fitComps(have({ units: ['Jax'] }), DATA).fits.map((f) => f.comp.id)).toEqual(['jax']);
  });
  it('un emblème : où il va, ce qu’il change, le palier qu’il fait atteindre', () => {
    const { fits, others } = fitComps(have({ emblems: ['PopEmblem'] }), DATA);
    // Jax gagne 0,3 place ; Ahri l’a joué, sans gain mesuré ; Ashe jamais.
    expect(fits.map((f) => f.comp.id)).toEqual(['jax', 'ahri']);
    expect(others.map((f) => f.comp.id)).toEqual(['ashe']);
    expect(fits[0].emblem!.placed).toEqual([{ emblem: 'PopEmblem', holder: 'Vi', reached: 4 }]);
    expect(fits[1].emblem!.placed).toEqual([{ emblem: 'PopEmblem', holder: 'Ahri', reached: 0 }]);
  });
  it('un objet déjà fini : qui le porte ; un objet que la compo n’utilise pas ne compte pas', () => {
    const { fits, others } = fitComps(have({ items: ['Blue'] }), DATA);
    expect(fits.map((f) => [f.comp.id, f.items])).toEqual([['ahri', [{ item: 'Blue', holder: 'Ahri', freq: 0.7 }]]]);
    expect(others.map((f) => f.comp.id)).toEqual(['jax', 'ashe']);
  });
  it('un objet radieux vaut son objet de base', () => {
    expect(fitComps(have({ items: ['ShinyBlue'] }), DATA).fits[0].items).toEqual([{ item: 'ShinyBlue', holder: 'Ahri', freq: 0.7 }]);
  });
  it('range par porteur ce qu’on lui donne, le carry d’abord', () => {
    const [first] = fitComps(have({ components: ['Sword', 'Tear', 'Bow'], emblems: ['PopEmblem'] }), DATA).fits;
    expect(byHolder(first)).toEqual([
      {
        holder: 'Jax',
        items: [
          { item: 'Shojin', state: 'build' },
          { item: 'Titan', state: 'wait', missing: 'Sword' },
        ],
      },
      { holder: 'Vi', items: [{ item: 'PopEmblem', state: 'have' }] },
    ]);
  });
  it('un porteur n’a que trois objets', () => {
    const mine = have({ items: ['Shojin', 'Titan', 'Blue', 'Runaan'] });
    const crowded = { ...DATA, comps: [comp('jax', 4.2, { items: { Shojin: [0.9, 'Jax', 0.09], Titan: [0.8, 'Jax', 0.08], Blue: [0.7, 'Jax', 0.07], Runaan: [0.6, 'Jax', 0.06] }, units: { Jax: 1 } })] };
    expect(fitComps(mine, crowded).fits[0].items.map((i) => i.item)).toEqual(['Shojin', 'Titan', 'Blue']);
  });
});

describe('la liste avec mes objets', () => {
  // Comme le tableau peut les donner : triées autrement que par force.
  const ids = ['ashe', 'jax', 'ahri'];
  const rank = (mine: Partial<Have>, only = ids, data = DATA) => rankWith(have(mine), data, only);

  it('met devant les compos qui s’en servent, de la meilleure place attendue à la moins bonne', () => {
    const { order, uses, rest } = rank({ components: ['Sword', 'Tear'] });
    expect(order).toEqual(['jax', 'ahri', 'ashe']);
    expect(uses.jax).toEqual({ holders: [{ holder: 'Jax', items: [{ item: 'Shojin', state: 'build' }] }], owned: [], effect: null });
    expect(uses.ahri.holders).toEqual([{ holder: 'Ahri', items: [{ item: 'Shojin', state: 'build' }] }]);
    // Ashe ne veut ni l’épée ni la larme : elle reste à la fin, sans rien à montrer.
    expect(uses.ashe).toBeUndefined();
    expect(rest).toBe(1);
  });
  it('les compos qui n’en font rien gardent leur ordre, à la fin', () => {
    const { order, rest, uses } = rank({ units: ['Vi'] });
    expect(order).toEqual(['jax', 'ashe', 'ahri']);
    expect(rest).toBe(2);
    expect(uses.jax).toEqual({ holders: [], owned: ['Vi'], effect: null });
  });
  it('un filtre ne garde que ses compos', () => {
    const { order, uses } = rank({ components: ['Sword', 'Tear'] }, ['ashe', 'ahri']);
    expect(order).toEqual(['ahri', 'ashe']);
    expect(Object.keys(uses)).toEqual(['ahri']);
  });
  it('un emblème oriente plus qu’un composant : les compos qui ne prennent que les composants viennent après', () => {
    const { order, uses, rest } = rank({ components: ['Bow', 'Bow'], emblems: ['RockEmblem'] });
    expect(order).toEqual(['ahri', 'jax', 'ashe']);
    expect(uses.ashe.holders).toEqual([{ holder: 'Ahri', items: [{ item: 'Runaan', state: 'build' }] }]);
    expect(uses.ashe.effect).toBeNull();
    expect(rest).toBe(0);
  });
  it('dit ce que change un emblème : l’écart mesuré, sur combien de plateaux, et le palier de son trait', () => {
    const { uses } = rank({ emblems: ['PopEmblem'] });
    expect(uses.jax.effect).toEqual({ basis: 'exact', delta: -0.6, n: 40, reached: [{ trait: 'Pop', from: 2, count: 4 }] });
    // Chez Ahri, le trait ne s’active pas : l’emblème n’est qu’un objet.
    expect(uses.ahri.effect).toEqual({ basis: 'exact', delta: 0.4, n: 10, reached: [{ trait: 'Pop', from: 0, count: 0 }] });
  });
  it('des emblèmes jamais vus ensemble : une estimation, emblème par emblème', () => {
    const { effect } = rank({ emblems: ['RockEmblem', 'PopEmblem'] }).uses.jax;
    expect(effect).toMatchObject({ basis: 'parts', n: 80 });
    // 0,3 pour l’un, 0,025 pour l’autre, et 60 % de la somme, arrondie.
    expect(effect!.delta).toBe(-0.2);
    expect(effect!.reached.map((r) => [r.trait, r.count])).toEqual([
      ['Pop', 4],
      ['Rock', 0],
    ]);
  });
  it('un seul des emblèmes a été vu : le chiffre est le sien, mesuré', () => {
    const rare = { ...DATA, sets: { PopEmblem: DATA.sets.PopEmblem } };
    expect(rank({ emblems: ['RockEmblem', 'PopEmblem'] }, ids, rare).uses.jax.effect).toEqual({
      basis: 'exact',
      delta: -0.6,
      n: 40,
      reached: [{ trait: 'Pop', from: 2, count: 4 }],
    });
  });
  it('le même emblème en double ne répète pas son trait', () => {
    const { effect, holders } = rank({ emblems: ['PopEmblem', 'PopEmblem'] }).uses.jax;
    expect(effect).toEqual({ basis: 'exact', delta: -0.8, n: 12, reached: [{ trait: 'Pop', from: 2, count: 4 }] });
    expect(holders.map((h) => h.holder)).toEqual(['Jax', 'Vi']);
  });
});

describe('quoi fabriquer, quoi viser', () => {
  it('jusqu’à trois objets qui se font maintenant : combien de compos les veulent, dont combien des dix meilleures', () => {
    const mine = have({ components: ['Sword', 'Tear', 'Bow'] });
    expect(bestSlams(mine, DATA)).toEqual([
      { item: 'Shojin', wanted: 2, top: 2 },
      { item: 'Titan', wanted: 1, top: 1 },
    ]);
    expect(bestSlams(mine, DATA, 1)).toHaveLength(1);
    // Les dix meilleures s’arrêtent à dix.
    const long = { ...DATA, comps: Array.from({ length: 14 }, (_, i) => ({ ...wants('jax'), id: `jax${i}` })) };
    expect(bestSlams(mine, long)[0]).toEqual({ item: 'Shojin', wanted: 14, top: 10 });
  });
  it('ne repropose pas un objet qu’on a déjà, même en version radieuse', () => {
    expect(bestSlams(have({ components: ['Sword', 'Tear', 'Bow'], items: ['Shojin'] }), DATA).map((s) => s.item)).toEqual(['Titan']);
    expect(bestSlams(have({ components: ['Tear', 'Tear'], items: ['ShinyBlue'] }), DATA)).toEqual([]);
  });
  it('à un composant près : lequel prendre au carrousel', () => {
    expect(bestAims(have({ components: ['Tear'] }), DATA)).toEqual([
      { item: 'Shojin', missing: 'Sword', wanted: 2, top: 2 },
      { item: 'Blue', missing: 'Tear', wanted: 1, top: 1 },
    ]);
    expect(bestAims(have({ components: ['Tear'], items: ['Shojin'] }), DATA).map((s) => s.item)).toEqual(['Blue']);
  });
  it('sans composant, rien à proposer', () => {
    expect(bestSlams(have({ emblems: ['PopEmblem'] }), DATA)).toEqual([]);
    expect(bestAims(EMPTY, DATA)).toEqual([]);
  });
});

describe('premiers objets à fabriquer', () => {
  it('ceux que le plus de compos utilisent ; `wanted` suit l’ordre des compos', () => {
    const list = slams(['Sword', 'Tear', 'Bow'], DATA);
    expect(list.map((s) => [s.item, s.wanted])).toEqual([
      ['Shojin', ['jax', 'ahri']],
      ['Titan', ['jax']],
    ]);
  });
  it('sans composant : les meilleurs premiers objets en général, sans emblème', () => {
    expect(slams([], DATA).map((s) => s.item)).toEqual(['Shojin', 'Titan', 'Blue', 'Runaan']);
  });
});

describe('avec un composant de plus', () => {
  it('les objets à un composant près, et lequel il manque ; ceux que le plus de compos veulent d’abord', () => {
    expect(soon(['Tear'], DATA)).toEqual([
      { item: 'Shojin', missing: 'Sword', wanted: ['jax', 'ahri'] },
      { item: 'Blue', missing: 'Tear', wanted: ['ahri'] },
    ]);
  });
  it('laisse de côté ce qu’on peut déjà fabriquer et ce que personne ne veut', () => {
    // Épée + larme : le Shojin se fait déjà. Il reste le second exemplaire, l’arc ou la spatule.
    expect(soon(['Sword', 'Tear'], DATA).map((s) => [s.item, s.missing])).toEqual([
      ['PopEmblem', 'Spatula'],
      ['Titan', 'Bow'],
      ['Blue', 'Tear'],
    ]);
    const nobody = { ...DATA, comps: DATA.comps.filter((c) => c.id === 'ashe') };
    expect(soon(['Tear'], nobody)).toEqual([]);
  });
  it('sans composant, rien : tout serait à deux composants près', () => {
    expect(soon([], DATA)).toEqual([]);
  });
});

describe('avec les chiffres du patch', () => {
  const real = haveData('fr');
  it('dit le palier habituel de chaque trait qui a un emblème', () => {
    const usual = (id: string) => real.comps.find((c) => c.id === id)!.usual;
    expect(usual('jax-bodyguard').DA_Bodyguard19).toBe(6);
    expect(usual('jhin-classical').DA_Virtuosos19).toBe(4);
    // Joué dans moins d’un plateau sur deux : le trait n’est pas là d’habitude.
    expect(usual('jhin-classical').DA_Hitmaker19).toBeUndefined();
  });
  it('chaque compo, chaque composant, chaque emblème est là', () => {
    expect(real.comps.map((c) => c.id)).toEqual(comps.map((c) => c.id));
    expect(Object.values(real.items).filter((i) => i.kind === 'component')).toHaveLength(10);
    expect(Object.values(real.items).filter((i) => i.kind === 'emblem')).toHaveLength(22);
    for (const c of real.comps) for (const id of Object.keys(c.items)) expect(real.items[id], id).toBeDefined();
  });
  it('un emblème répond toujours par plusieurs options : jamais une compo imposée', () => {
    for (const [id, one] of Object.entries(real.items)) {
      if (one.kind !== 'emblem') continue;
      const { fits } = fitComps(have({ emblems: [id] }), real);
      if (real.sets[id]) expect(fits.length, id).toBeGreaterThanOrEqual(3);
    }
  });
  it('BF, Larme et Arc : Jax d’abord, avec une Lance de Shojin à fabriquer', () => {
    const mine = have({ components: ['DA_Component_BFSword', 'DA_Component_TearOfTheGoddess', 'DA_Component_RecurveBow'] });
    const { order, uses } = rankWith(mine, real, real.comps.map((c) => c.id).reverse());
    expect(order[0]).toBe('jax-bodyguard');
    expect(uses[order[0]].holders[0]).toMatchObject({ holder: 'DA_Jax19', items: [{ item: 'DA_SpearOfShojin', state: 'build' }, { state: 'wait' }] });
    const [first] = bestSlams(mine, real);
    expect(first.item).toBe('DA_SpearOfShojin');
    expect(first.top).toBeGreaterThanOrEqual(7);
    expect(first.wanted).toBeGreaterThan(first.top);
  });
  it('quatre composants au hasard trouvent un usage dans presque toutes les compos', () => {
    const mine = have({ components: ['DA_Component_BFSword', 'DA_Component_TearOfTheGoddess', 'DA_Component_ChainVest', 'DA_Component_NegatronCloak'] });
    const { fits } = fitComps(mine, real);
    expect(fits).toHaveLength(comps.length);
    expect(fits.filter((f) => f.made.builds.length > 0).length).toBeGreaterThan(comps.length * 0.9);
  });
  it('dix composants restent instantanés', () => {
    const ids = Object.entries(real.items).flatMap(([id, one]) => (one.kind === 'component' ? [id] : []));
    const from = performance.now();
    fitComps(have({ components: ids }), real);
    expect(performance.now() - from).toBeLessThan(400);
  });
});
