import { describe, expect, it } from 'vitest';
import { FAMILIES, findRecipes, madeWith, pairKey, readPick, recipeIndex, writePick, type Family } from '@/lib/recipes';
import { recipeData } from '@/lib/recipes-data';

const data = recipeData('fr');
const index = recipeIndex(data);
const plain = (ids: Iterable<string>) => [...ids].map((id) => id.replace(/^DA_/, '')).sort();

describe('table des recettes', () => {
  it('est complète : dix composants, et un objet pour chacune des 55 paires, dans les deux sens', () => {
    expect(data.components).toHaveLength(10);
    for (const a of data.components) {
      for (const b of data.components) {
        const made = index.made.get(pairKey(a.id, b.id));
        expect(made, `${a.name} + ${b.name}`).toBeDefined();
        expect(index.made.get(pairKey(b.id, a.id))).toBe(made);
      }
    }
    expect(data.items.filter((i) => i.recipe)).toHaveLength(55);
  });

  it('garde à part les emblèmes qu’on ne peut pas fabriquer', () => {
    const alone = data.items.filter((i) => !i.recipe);
    expect(alone).toHaveLength(6);
    expect(alone.every((i) => i.kind === 'emblem' && i.trait)).toBe(true);
  });

  it('dit ce que donne un composant : dix objets, le meilleur effet mesuré d’abord, l’inconnu à la fin', () => {
    const list = madeWith('DA_Component_BFSword', data);
    expect(list).toHaveLength(10);
    expect(list.find((x) => x.item.id === 'DA_SpearOfShojin')!.partner).toBe('DA_Component_TearOfTheGoddess');
    expect(list.find((x) => x.item.id === 'DA_Deathblade')!.partner).toBe('DA_Component_BFSword');
    const deltas = list.map((x) => x.item.delta ?? Infinity);
    expect(deltas).toEqual([...deltas].sort((a, b) => a - b));
  });

  it('part de l’objet fabriqué le plus joué du patch', () => {
    const picks = data.items.filter((i) => i.recipe).map((i) => i.pick);
    expect(data.items.find((i) => i.id === data.first)!.pick).toBe(Math.max(...picks));
  });
});

describe('sur qui et où', () => {
  const things = [...data.components, ...data.items];

  it('nomme chaque compo et chaque champion cités, une seule fois dans les données', () => {
    for (const thing of things) for (const { id } of thing.comps) expect(data.comps[id]?.lead, id).toBeTruthy();
    for (const item of data.items) for (const { id } of item.holders) expect(data.units[id]?.href, id).toBeTruthy();
    expect(new Set(things.flatMap((thing) => thing.comps.map((comp) => comp.id)))).toEqual(new Set(Object.keys(data.comps)));
  });

  it('un composant dit combien chaque compo en demande, un objet sur quelle part de ses plateaux il est', () => {
    for (const { name, comps } of data.components) {
      expect(comps.length, name).toBeGreaterThan(0);
      // Une compo qui n'en demande jamais n'a rien à faire ici : la Poêle à frire en montrait deux à zéro.
      for (const { id, perBoard } of comps) expect(perBoard, `${name}, ${id}`).toBeGreaterThan(0);
    }
    const shojin = data.items.find((i) => i.id === 'DA_SpearOfShojin')!;
    expect(shojin.comps.every((comp) => comp.perBoard === undefined && comp.freq > 0 && comp.freq <= 1)).toBe(true);
  });
});

describe('à quoi sert un objet', () => {
  /** Relu objet par objet dans les textes du jeu (patch 19.2). */
  const READ: Record<Exclude<Family, 'emblem'>, string[]> = {
    antiheal: ['Morellonomicon', 'RedBuff', 'SunfireCape'],
    sunder: ['Evenshroud', 'LastWhisper'],
    shred: ['IonicSpark', 'VoidStaff'],
    precision: ['InfinityEdge', 'JeweledGauntlet'],
    mana: ['AdaptiveHelm', 'BlueBuff', 'NashorsTooth', 'ProtectorsVow', 'SpearOfShojin'],
    vamp: ['Bloodthirster', 'HandOfJustice', 'HextechGunblade'],
    steady: ['EdgeOfNight', 'Quicksilver', 'TitansResolve'],
    team: ['TacticiansCape', 'TacticiansCrown', 'TacticiansShield'],
  };

  it('range chaque objet comme le dit son texte', () => {
    for (const [family, ids] of Object.entries(READ)) {
      expect(plain(findRecipes('', family as Family, data)!), family).toEqual(ids);
    }
    expect(findRecipes('', 'emblem', data)!.size).toBe(22);
    expect(new Set(data.items.flatMap((i) => i.families))).toEqual(new Set(FAMILIES));
  });

  it('n’allume rien de particulier tant qu’on ne cherche rien', () => {
    expect(findRecipes('  ', null, data)).toBeNull();
  });
});

describe('recherche', () => {
  it('trouve un objet par son nom, français ou anglais, sans les accents', () => {
    expect(plain(findRecipes('shojin', null, data)!)).toEqual(['SpearOfShojin']);
    expect(plain(findRecipes('rabadon', null, data)!)).toEqual(['RabadonsDeathcap']);
    expect(plain(findRecipes('deathblade', null, data)!)).toEqual(['Deathblade']);
    expect(plain(findRecipes('lame funeste', null, data)!)).toEqual(['Deathblade']);
  });

  it('trouve un emblème par son trait', () => {
    expect(plain(findRecipes('bourreau', null, data)!)).toEqual(plain(data.items.filter((i) => i.trait?.name === 'Bourreau').map((i) => i.id)));
    expect(findRecipes('bourreau', null, data)!.size).toBe(1);
  });

  it('un composant allume tout ce qu’il permet de fabriquer', () => {
    const lit = findRecipes('larme', null, data)!;
    expect(lit.has('DA_Component_TearOfTheGoddess')).toBe(true);
    expect(madeWith('DA_Component_TearOfTheGoddess', data).every(({ item }) => lit.has(item.id))).toBe(true);
  });

  it('deux composants tapés donnent leur objet, dans les deux langues et dans n’importe quel ordre', () => {
    expect(plain(findRecipes('bf larme', null, data)!)).toEqual(['SpearOfShojin']);
    expect(plain(findRecipes('Tear sword', null, data)!)).toEqual(['SpearOfShojin']);
    expect(plain(findRecipes('larme larme', null, data)!)).toEqual(['BlueBuff']);
    expect(plain(findRecipes('lame infini', null, data)!)).toEqual(['InfinityEdge']);
    expect(plain(findRecipes('IE', null, data)!)).toEqual(['InfinityEdge']);
    expect(plain(findRecipes('HoJ', null, data)!)).toEqual(['HandOfJustice']);
  });

  it('se combine avec une famille, le composant cherché reste allumé', () => {
    const tear = 'DA_Component_TearOfTheGoddess';
    const mana = madeWith(tear, data).flatMap(({ item }) => (item.families.includes('mana') ? [item.id] : []));
    expect(mana.length).toBeGreaterThan(2);
    expect(plain(findRecipes('larme', 'mana', data)!)).toEqual(plain([tear, ...mana]));
  });
});

describe('adresse', () => {
  it('garde ce qu’on regarde, objet ou composant', () => {
    for (const id of ['DA_SpearOfShojin', 'DA_Component_BFSword', data.items.find((i) => i.kind === 'emblem')!.id]) {
      expect(readPick(new URLSearchParams(writePick(id)), index)).toBe(id);
    }
  });

  it('ignore une adresse inconnue', () => {
    expect(readPick(new URLSearchParams('i=NImporteQuoi'), index)).toBeNull();
    expect(readPick(new URLSearchParams(''), index)).toBeNull();
  });
});
