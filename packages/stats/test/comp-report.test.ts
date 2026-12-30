import { describe, expect, it } from 'vitest';
import type { GameData } from '@spatgg/game-data';
import {
  compReport,
  indexGame,
  levelGap,
  prudentAverage,
  slugsFor,
  tierOf,
  toBoard,
  typicalBoard,
  type Board,
  type RawParticipant,
} from '../src';

const recipe = (id: string, a: string, b: string) => ({ id, kind: 'standard', trait: null, recipe: [a, b] });
const game = {
  meta: { set: 19 },
  champions: [
    { id: 'Star', cost: 4 },
    { id: 'Duo', cost: 4 },
    { id: 'Wall', cost: 4 },
    { id: 'Low1', cost: 1 },
    { id: 'Low2', cost: 2 },
    { id: 'Low3', cost: 3 },
    { id: 'Extra', cost: 3 },
    { id: 'Legend', cost: 5 },
  ],
  traits: [
    { id: 'Pop', unique: false },
    { id: 'Rock', unique: false },
    { id: 'Solo', unique: true },
  ],
  items: [
    { id: 'Sword', kind: 'component', trait: null, recipe: null },
    { id: 'Rod', kind: 'component', trait: null, recipe: null },
    { id: 'Vest', kind: 'component', trait: null, recipe: null },
    recipe('Blade', 'Sword', 'Sword'),
    recipe('Hat', 'Rod', 'Rod'),
    recipe('Gun', 'Sword', 'Rod'),
    { id: 'HatRadiant', kind: 'radiant', trait: null, recipe: null },
    recipe('DA_BrambleVest', 'Vest', 'Vest'),
    { id: 'Relic', kind: 'artifact', trait: null, recipe: null },
    { id: 'Pop_Emblem', kind: 'emblem', trait: 'Pop', recipe: ['Sword', 'Vest'] },
  ],
} as unknown as GameData;
const gi = indexGame(game);

type Unit = [id: string, star?: number, items?: string[]];
const make = (placement: number, units: Unit[], options: { level?: number; traits?: [string, number, number][] } = {}): Board =>
  toBoard(
    {
      placement,
      level: options.level ?? 8,
      last_round: 30,
      units: units.map(([character_id, tier = 2, itemNames = []]) => ({ character_id, tier, itemNames })),
      traits: (options.traits ?? []).map(([name, num_units, style]) => ({ name, num_units, style, tier_current: 1 })),
    } as RawParticipant,
    gi,
  );
const CARRY = ['Blade', 'Hat', 'Gun'];
const TANK = ['DA_BrambleVest', 'DA_BrambleVest', 'DA_BrambleVest'];

describe('place prudente et tier', () => {
  it('rapproche de 4,5 une moyenne tirée de peu de parties', () => {
    expect(prudentAverage(4, 120)).toBeCloseTo(4.25, 10);
    expect(prudentAverage(4, 100000)).toBeCloseTo(4, 2);
  });
  it('donne le tier d’après les places gagnées sur la moyenne d’un lobby', () => {
    expect([4.1, 4.3, 4.35, 4.4, 4.5, 4.6, 4.8, 4.9, 5.2].map(tierOf)).toEqual(['S', 'S', 'A', 'A', 'B', 'B', 'C', 'C', 'D']);
  });
});

describe('écart à niveau égal', () => {
  it('compare avec et sans, niveau par niveau : finir au niveau 9 ne compte pas comme un effet', () => {
    // Niveau 9 : 2 avec, 3 sans → −1 ; niveau 8 : 5 avec, 5 sans → 0. Trois plateaux « avec » au 9, un au 8.
    const withIt = [make(2, [], { level: 9 }), make(2, [], { level: 9 }), make(2, [], { level: 9 }), make(5, [])];
    const without = [make(3, [], { level: 9 }), make(3, [], { level: 9 }), make(5, []), make(5, [])];
    expect(levelGap(withIt, without)?.delta).toBeCloseTo(-0.75, 10);
  });
  it('ignore un niveau sans point de comparaison, et rend null s’il n’en reste aucun', () => {
    expect(levelGap([make(1, [], { level: 10 }), make(4, [])], [make(5, [])])?.delta).toBeCloseTo(-1, 10);
    expect(levelGap([make(1, [], { level: 10 })], [make(5, [])])).toBeNull();
  });
});

describe('plateau type', () => {
  it('rend un plateau vraiment joué, le plus représentatif, à la taille habituelle', () => {
    const a: Unit[] = [['Star'], ['Wall'], ['Low1']];
    const b: Unit[] = [['Star'], ['Wall'], ['Low2']];
    const list = [make(1, a), make(2, a), make(3, a), make(4, b), make(8, [['Star']]), make(5, [['Star'], ['Duo'], ['Extra']])];
    expect(typicalBoard(list).map((u) => u.id)).toEqual(['Low1', 'Star', 'Wall']);
  });
  it('donne à chaque unité ses étoiles les plus fréquentes', () => {
    const list = [make(1, [['Star', 2], ['Low1', 3]]), make(2, [['Star', 2], ['Low1', 3]]), make(8, [['Star', 1], ['Low1', 3]])];
    expect(typicalBoard(list)).toEqual([
      { id: 'Low1', star: 3 },
      { id: 'Star', star: 2 },
    ]);
  });
});

describe('noms', () => {
  it('nomme une compo carry + trait, et ajoute l’unité qui la distingue si le nom est pris', () => {
    const names = { units: new Map([['a', 'Jinx'], ['b', "Kai'Sa"], ['c', 'Dr. Mundo']]), traits: new Map([['t', 'R&B'], ['u', 'True Damage']]) };
    expect(
      slugsFor(
        [
          { carry: 'a', trait: 't', others: ['b'] },
          { carry: 'b', trait: 'u', others: ['a'] },
          { carry: 'a', trait: 't', others: ['b', 'c'] },
          { carry: 'a', trait: 't', others: ['b', 'c'] },
          { carry: 'c', trait: null, others: [] },
        ],
        names,
      ),
    ).toEqual([
      { slug: 'jinx-r-b', partner: null },
      { slug: 'kaisa-true-damage', partner: null },
      { slug: 'jinx-kaisa-r-b', partner: 'b' },
      { slug: 'jinx-dr-mundo-r-b', partner: 'c' },
      { slug: 'dr-mundo', partner: null },
    ]);
  });
});

describe('rapport d’une compo', () => {
  const traits: [string, number, number][] = [
    ['Pop', 4, 2],
    ['Rock', 2, 1],
    ['Solo', 1, 3],
  ];
  const full = (placement: number, extra: Unit[] = [], level = 8) =>
    make(placement, [['Star', 2, CARRY], ['Wall', 2, TANK], ['Low1'], ['Low2'], ...extra], { level, traits });
  /** Plateau raté : carry à 1 étoile, un seul objet. */
  const missed = (placement: number) => make(placement, [['Star', 1, ['Blade']], ['Wall', 1, ['DA_BrambleVest']], ['Low1']], { traits: [['Rock', 2, 1]] });
  const list = [full(1), full(2), full(3), full(4, [['Legend']], 9), missed(7), missed(8)];
  // Lobbies : les deux premiers plateaux se disputaient la compo, les autres étaient seuls dessus.
  const players = [2, 2, 1, 1, 1, 1];
  const report = compReport({ boards: list, players, totalBoards: 48, lobbies: 6, previous: null }, gi, { lever: 1, build: 1, level: 1 });

  it('garde les parties perdues dans la moyenne', () => {
    expect(report).toMatchObject({ n: 6, avg: 4.167, top4: 0.6667, win: 0.1667, pick: 0.125, places: [1, 1, 1, 1, 0, 0, 1, 1] });
    expect(report.perGame).toBe(1);
  });
  it('désigne le carry par ses objets offensifs, pas par ses objets', () => {
    expect(report.carry).toBe('Star');
    expect(report.carriers.map((c) => [c.id, c.role])).toEqual([
      ['Star', 'carry'],
      ['Wall', 'tank'],
    ]);
    expect(report.trait).toBe('Pop');
  });
  it('dit ce que devient la compo selon les étoiles du carry', () => {
    expect(report.carriers[0].stars).toEqual([
      { star: 1, n: 2, avg: 7.5 },
      { star: 2, n: 4, avg: 2.5 },
    ]);
  });
  it('compare la compo seul ou à plusieurs dessus', () => {
    expect(report.contested).toEqual([
      { players: 1, n: 4, avg: 5.5 },
      { players: 2, n: 2, avg: 1.5 },
    ]);
  });
  it('compte les composants par plateau, y compris ceux des objets radieux', () => {
    const radiant = make(1, [['Star', 2, ['HatRadiant']], ['Wall', 2, ['Blade']]]);
    const r = compReport({ boards: [radiant, radiant], players: [1, 1], totalBoards: 16, lobbies: 2, previous: null }, gi, { lever: 1, build: 1, level: 1 });
    expect(r.components).toEqual([
      { id: 'Rod', perBoard: 2 },
      { id: 'Sword', perBoard: 2 },
    ]);
  });
  it('donne les combinaisons d’objets du carry et leur fréquence quand il a ses trois objets', () => {
    expect(report.carriers[0].full).toEqual({ n: 4, avg: 2.5 });
    expect(report.carriers[0].builds).toEqual([{ items: ['Blade', 'Gun', 'Hat'], n: 4, avg: 2.5, rate: 1 }]);
    expect(report.carriers[0].items.map((i) => i.id).sort()).toEqual(['Blade', 'Gun', 'Hat']);
  });
  it('met la combinaison la plus jouée en premier, puis les meilleures ; un objet radieux compte comme sa base', () => {
    const trio = (placement: number, items: string[]) => make(placement, [['Star', 2, items]]);
    const boards = [
      ...[4, 4, 5, 5].map((p) => trio(p, ['Blade', 'Blade', 'Gun'])),
      trio(4, ['Blade', 'Blade', 'HatRadiant']),
      trio(4, ['Blade', 'Hat', 'Blade']),
      ...[1, 1].map((p) => trio(p, ['Gun', 'Gun', 'Hat'])),
      // Un artefact ne se fabrique pas : il ne fait pas une combinaison à viser.
      ...[1, 1].map((p) => trio(p, ['Gun', 'Gun', 'Relic'])),
    ];
    const r = compReport({ boards, players: boards.map(() => 1), totalBoards: 80, lobbies: 10, previous: null }, gi, { lever: 1, build: 1, level: 1 });
    expect(r.carriers[0].builds).toEqual([
      { items: ['Blade', 'Blade', 'Gun'], n: 4, avg: 4.5, rate: 0.4 },
      { items: ['Gun', 'Gun', 'Hat'], n: 2, avg: 1, rate: 0.2 },
      { items: ['Blade', 'Blade', 'Hat'], n: 2, avg: 4, rate: 0.2 },
    ]);
    expect(r.carriers[0].items.map((i) => i.id)).not.toContain('HatRadiant');
    expect(r.carriers[0].items.find((i) => i.id === 'Relic')).toMatchObject({ n: 2, avg: 1 });
  });
  it('donne le plateau type de chaque niveau', () => {
    expect(report.boards.map((b) => [b.level, b.n, b.units.map((u) => u.id)])).toEqual([
      [8, 5, ['Low1', 'Low2', 'Star', 'Wall']],
      [9, 1, ['Legend', 'Low1', 'Low2', 'Star', 'Wall']],
    ]);
  });
  it('mesure ce qu’un emblème, un artefact ou une unité change, à niveau égal', () => {
    const plain = Array.from({ length: 6 }, () => full(5));
    const crowned = Array.from({ length: 6 }, () => make(3, [['Star', 2, CARRY], ['Wall', 2, TANK], ['Low1', 2, ['Pop_Emblem']], ['Low2'], ['Extra', 2, ['Relic']]], { traits }));
    const boards = [...plain, ...crowned];
    const r = compReport({ boards, players: boards.map(() => 1), totalBoards: 96, lobbies: 12, previous: null }, gi, { lever: 2, build: 1, level: 1 });
    expect(r.levers.map((l) => [l.kind, l.id, l.holder, l.n, l.delta])).toEqual([
      ['emblem', 'Pop_Emblem', 'Low1', 6, -2],
      ['artifact', 'Relic', 'Extra', 6, -2],
      ['unit', 'Extra', null, 6, -2],
    ]);
  });
  it('garde la mesure du patch précédent', () => {
    const r = compReport({ boards: list, players, totalBoards: 48, lobbies: 6, previous: { boards: [full(1), full(3)], totalBoards: 32 } }, gi);
    expect(r.previous).toEqual({ n: 2, avg: 2, pick: 0.0625 });
  });
});
