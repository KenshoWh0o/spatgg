import { describe, expect, it } from 'vitest';
import type { GameData } from '@spatgg/game-data';
import {
  Acc,
  carryOf,
  clusterBoards,
  computeStats,
  emblemTraitOf,
  indexGame,
  itemRole,
  mainTraitOf,
  margin95,
  playStyleOf,
  subsets,
  tiersByRank,
  toBoard,
  type Board,
  type RawMatch,
  type RawParticipant,
} from '../src';

const game = {
  meta: { set: 19 },
  champions: [
    { id: 'A', cost: 1 },
    { id: 'B', cost: 4 },
    { id: 'C', cost: 4 },
    { id: 'D', cost: 2 },
  ],
  traits: [
    { id: 'T1', unique: false },
    { id: 'T2', unique: false },
    { id: 'U', unique: true },
  ],
  items: [
    { id: 'Sword', kind: 'component', trait: null },
    { id: 'Blade', kind: 'standard', trait: null },
    { id: 'Bow', kind: 'standard', trait: null },
    { id: 'Shield', kind: 'standard', trait: null },
    { id: 'Shiny', kind: 'radiant', trait: null },
    { id: 'T1_Emblem', kind: 'emblem', trait: 'T1' },
  ],
} as unknown as GameData;
const gi = indexGame(game);

const unit = (id: string, items: string[] = [], tier = 1) => ({ character_id: id, itemNames: items, tier });
const participant = (placement: number, units: ReturnType<typeof unit>[], traits: RawParticipant['traits'] = []): RawParticipant => ({
  placement,
  level: 8,
  last_round: 30,
  units,
  traits,
});
const match = (id: string, participants: RawParticipant[]): RawMatch => ({
  metadata: { match_id: id },
  info: { game_datetime: Date.UTC(2026, 11, 10), queue_id: 1100, tft_set_number: 19, participants },
});

describe('Acc', () => {
  it('calcule moyenne, top 4, victoires et fréquence', () => {
    const a = new Acc();
    for (const p of [1, 4, 5, 8]) a.add(p);
    expect(a.result(8)).toEqual({ n: 4, avg: 4.5, top4: 0.5, win: 0.25, pick: 0.5 });
  });
});

describe('tier et marge d’erreur', () => {
  it('donne des tiers relatifs au rang : une poignée de S, le gros de la liste en B, C et D', () => {
    const averages = Array.from({ length: 100 }, (_, i) => 3 + i * 0.01);
    const tiers = tiersByRank(averages);
    const count = (t: string) => tiers.filter((x) => x === t).length;
    expect([count('S'), count('A'), count('B'), count('C'), count('D')]).toEqual([6, 12, 22, 25, 35]);
    expect(tiers[0]).toBe('S');
    expect(tiers[99]).toBe('D');
  });
  it('ne met jamais en S, A ou B une compo qui ne bat pas la moyenne', () => {
    expect(tiersByRank([4.6, 4.7, 4.8])).toEqual(['C', 'C', 'D']);
  });
  it('donne la marge d’erreur à 95 % d’une place moyenne, à partir du nombre de plateaux à chaque place', () => {
    // Places 1, 2, 3, 4 deux fois chacune : moyenne 2,5, écart-type 1,195, marge 1,96 × 1,195 ÷ √8.
    expect(margin95([2, 2, 2, 2, 0, 0, 0, 0])).toBeCloseTo(0.828, 3);
    expect(margin95([0, 0, 0, 0, 5, 0, 0, 0])).toBe(0);
    expect(margin95([0, 0, 0, 0, 0, 0, 0, 0])).toBeNull();
    expect(margin95([1, 0, 0, 0, 0, 0, 0, 0])).toBeNull();
  });
});

describe('plateau', () => {
  it('compte les objets complets et repère les emblèmes, même inconnus', () => {
    const b = toBoard(participant(1, [unit('B', ['Blade', 'Sword', 'T1_Emblem']), unit('A', ['T2_Emblem', 'Shiny'])]), gi);
    expect(b.units.map((u) => u.completed)).toEqual([1, 1]);
    expect(b.emblems).toEqual([
      { item: 'T1_Emblem', trait: 'T1', holder: 'B' },
      { item: 'T2_Emblem', trait: 'T2', holder: 'A' },
    ]);
  });
  it('classe les objets : défensifs, neutres, offensifs, radieux comme leur base', () => {
    const g = { ...gi, kind: new Map([...gi.kind, ['DA_WarmogsArmor', 'standard'], ['DA_WarmogsArmorRadiant', 'radiant'], ['DA_ThiefsGloves', 'standard'], ['Relic', 'artifact']]) };
    expect(itemRole('DA_WarmogsArmor', g)).toBe('defense');
    expect(itemRole('DA_WarmogsArmorRadiant', g)).toBe('defense');
    expect(itemRole('DA_ThiefsGloves', g)).toBe('neutral');
    expect(itemRole('Relic', g)).toBe('neutral');
    expect(itemRole('Blade', g)).toBe('offense');
    expect(itemRole('Sword', g)).toBeNull();
  });
  it('emblemTraitOf distingue emblèmes connus, inconnus et objets ordinaires', () => {
    expect(emblemTraitOf('T1_Emblem', gi)).toBe('T1');
    expect(emblemTraitOf('T2_Emblem', gi)).toBe('T2');
    expect(emblemTraitOf('Nope_Emblem', gi)).toBeNull();
    expect(emblemTraitOf('Blade', gi)).toBeUndefined();
  });
  it('ignore les traits inactifs', () => {
    const b = toBoard(participant(2, [], [{ name: 'T1', num_units: 1, style: 0, tier_current: 0 }]), gi);
    expect(b.traits).toEqual([]);
  });
});

const board = (units: Board['units'], traits: Board['traits'] = [], placement = 1): Board => ({
  placement,
  level: 8,
  lastRound: 30,
  units,
  traits,
  emblems: [],
});
const bu = (id: string, completed: number, cost = 4, star = 2, offensive = completed) => ({
  id,
  cost,
  star,
  items: [],
  completed,
  offensive,
});

describe('carry et trait principal', () => {
  it('prend l’unité au plus d’objets complets, puis la plus chère, puis la plus étoilée', () => {
    expect(carryOf(board([bu('A', 3, 1), bu('B', 2)]))?.id).toBe('A');
    expect(carryOf(board([bu('A', 2, 1), bu('B', 2, 4)]))?.id).toBe('B');
    expect(carryOf(board([bu('C', 2, 4, 1), bu('B', 2, 4, 2)]))?.id).toBe('B');
    expect(carryOf(board([bu('A', 1)]))).toBeNull();
  });
  it('préfère les objets offensifs : un tank à 3 objets défensifs n’est pas le carry', () => {
    expect(carryOf(board([bu('Tank', 3, 4, 2, 0), bu('Carry', 2, 3, 2, 2)]))?.id).toBe('Carry');
    // Plateau sans objet offensif : on garde l'unité la plus équipée.
    expect(carryOf(board([bu('Tank', 3, 4, 2, 0), bu('Other', 2, 4, 2, 0)]))?.id).toBe('Tank');
  });
  it('ignore les traits uniques et préfère le style le plus haut', () => {
    const traits = [
      { id: 'U', units: 1, style: 3, unique: true },
      { id: 'T1', units: 6, style: 2, unique: false },
      { id: 'T2', units: 4, style: 4, unique: false },
    ];
    expect(mainTraitOf(board([], traits))).toBe('T2');
    expect(mainTraitOf(board([], [traits[0]]))).toBeNull();
  });
});

describe('regroupement', () => {
  it('rattache un petit groupe au plus grand groupe du même carry', () => {
    const big = Array.from({ length: 5 }, () => board([bu('B', 3)], [{ id: 'T1', units: 4, style: 2, unique: false }]));
    const small = [board([bu('B', 3)], [{ id: 'T2', units: 2, style: 1, unique: false }])];
    const orphan = [board([bu('C', 3)], [{ id: 'T2', units: 2, style: 1, unique: false }])];
    const none = [board([bu('A', 0)])];
    expect(clusterBoards([...big, ...small, ...orphan, ...none], 3)).toEqual([...Array(6).fill('B|T1'), null, null]);
  });
  it('sous-ensembles : 7 pour 3 éléments, limités en taille', () => {
    expect(subsets(['a', 'b', 'c'], 4)).toHaveLength(7);
    expect(subsets(['a', 'b', 'c'], 1)).toEqual([['a'], ['b'], ['c']]);
  });
  it('style de jeu', () => {
    const c = (cost: number, threeStar = 0, unlockLevel = 0) => ({ cost, threeStar, unlockLevel });
    const level = (n: number) => ({ style: 'level', level: n, rerollLevel: null });
    const reroll = (n: number) => ({ style: 'reroll', level: n, rerollLevel: null });
    expect(playStyleOf(c(1, 0.8))).toEqual(reroll(5));
    expect(playStyleOf(c(2, 0.7))).toEqual(reroll(6));
    expect(playStyleOf(c(3, 0.6), [c(2, 0.9)])).toEqual(reroll(7));
    expect(playStyleOf(c(3, 0.2))).toEqual(level(8));
    expect(playStyleOf(c(4, 0.1))).toEqual(level(8));
    // Pas de reroll de 4 PO (aucune source) ; un 4 PO souvent 3 étoiles reste une compo niveau 8.
    expect(playStyleOf(c(4, 0.6))).toEqual(level(8));
    // Les autres porteurs d'objets ne relèvent pas le niveau (souvent des tanks).
    expect(playStyleOf(c(4), [c(5)])).toEqual(level(8));
    expect(playStyleOf(c(5))).toEqual(level(9));
    // Hybride : unités bon marché visées en 3 étoiles, puis montée pour le carry.
    expect(playStyleOf(c(5), [c(2, 1), c(1, 0.9)])).toEqual({ style: 'hybrid', level: 9, rerollLevel: 6 });
    expect(playStyleOf(c(4), [c(3, 0.6)])).toEqual({ style: 'hybrid', level: 8, rerollLevel: 7 });
    // Déblocage exigeant un niveau : plancher.
    expect(playStyleOf(c(7, 0, 9))).toEqual(level(9));
    expect(playStyleOf(c(7, 0, 10))).toEqual(level(10));
    expect(playStyleOf(null)).toEqual(level(8));
  });
});

describe('computeStats', () => {
  const lobby = (id: string) =>
    match(
      id,
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) =>
        p <= 4
          ? participant(p, [unit('B', ['Blade', 'Bow', 'Shield'], 2), unit('A', ['T1_Emblem'])], [
              { name: 'T1', num_units: 2, style: 1, tier_current: 1 },
            ])
          : participant(p, [unit('C', ['Blade', 'Bow']), unit('D', [], 3)], [{ name: 'T2', num_units: 2, style: 1, tier_current: 1 }]),
      ),
    );
  const stats = computeStats([{ match: lobby('M1'), seed: 'master_plus' }, { match: lobby('M2') }], game, {
    region: 'euw1',
    rank: 'emerald_plus',
    thresholds: { comp: 2, unitItem: 1, build: 1, emblemSet: 1 },
    now: new Date(Date.UTC(2026, 11, 12)),
  });

  it('compte parties, plateaux et graines', () => {
    expect(stats.meta.games).toBe(2);
    expect(stats.meta.boards).toBe(16);
    expect(stats.meta.seeds).toEqual({ master_plus: 1, unknown: 1 });
  });
  it('donne les stats des unités et des objets', () => {
    const b = stats.units.find((u) => u.id === 'B')!;
    expect(b).toMatchObject({ n: 8, avg: 2.5, top4: 1, win: 0.25, pick: 0.5 });
    expect(b.byStar['2']?.n).toBe(8);
    const d = stats.units.find((u) => u.id === 'D')!;
    expect(d.byStar['3']).toMatchObject({ n: 8, avg: 6.5 });
    expect(stats.items.find((i) => i.id === 'Blade')).toMatchObject({ n: 16, avg: 4.5 });
  });
  it('détecte deux compos et leur plateau type', () => {
    expect(stats.comps.map((c) => c.id)).toEqual(['B|T1', 'C|T2']);
    const [first, second] = stats.comps;
    expect(first).toMatchObject({ n: 8, avg: 2.5, placements: [2, 2, 2, 2, 0, 0, 0, 0], board: ['B', 'A'] });
    expect(first.units[0].builds[0].items).toEqual(['Blade', 'Bow', 'Shield']);
    expect(first.emblems[0]).toMatchObject({ id: 'T1_Emblem', holder: 'A', n: 8, traitUnits: 2 });
    expect(second.units.find((u) => u.id === 'D')?.threeStar).toBe(1);
  });
  it('ne donne un tier qu’aux compos assez jouées', () => {
    expect(stats.comps.map((c) => c.tier)).toEqual(['B', 'D']);
    const strict = computeStats([{ match: lobby('M1') }, { match: lobby('M2') }], game, {
      region: 'euw1',
      rank: 'emerald_plus',
      thresholds: { comp: 2, unitItem: 1, build: 1, emblemSet: 1, tierPick: 0.6 },
    });
    expect(strict.comps.map((c) => c.tier)).toEqual([null, null]);
    expect(strict.comps.map((c) => c.contest)).toEqual(['low', 'low']);
  });
  it('classe les compos et donne leur tier sur la place moyenne affichée, même avec peu de parties', () => {
    // X (B|T1) : 4 parties, place moyenne 1,5 ; Y (C|T2) : 12 parties, 2,833 ; Z (D|T2) : 16 parties, 6,5.
    // Un classement « corrigé vers 4,5 » mettrait Y devant X : la liste ne suivrait plus les chiffres affichés.
    const boards = {
      X: participant(0, [unit('B', ['Blade', 'Bow', 'Shield'], 2), unit('A', ['T1_Emblem'])], [
        { name: 'T1', num_units: 2, style: 1, tier_current: 1 },
      ]),
      Y: participant(0, [unit('C', ['Blade', 'Bow']), unit('D', [], 3)], [{ name: 'T2', num_units: 2, style: 1, tier_current: 1 }]),
      Z: participant(0, [unit('D', ['Blade', 'Bow']), unit('A')], [{ name: 'T2', num_units: 2, style: 1, tier_current: 1 }]),
    };
    const lobbyOf = (id: string, order: (keyof typeof boards)[]) =>
      match(
        id,
        order.map((key, index) => ({ ...boards[key], placement: index + 1 })),
      );
    const first = ['X', 'Y', 'Y', 'Y', 'Z', 'Z', 'Z', 'Z'] as const;
    const second = ['Y', 'X', 'Y', 'Y', 'Z', 'Z', 'Z', 'Z'] as const;
    const s = computeStats(
      [lobbyOf('M1', [...first]), lobbyOf('M2', [...first]), lobbyOf('M3', [...second]), lobbyOf('M4', [...second])].map((m) => ({ match: m })),
      game,
      { region: 'euw1', rank: 'emerald_plus', thresholds: { comp: 2, unitItem: 1, build: 1, emblemSet: 1 } },
    );
    expect(s.comps.map((c) => [c.id, c.n, c.avg])).toEqual([
      ['B|T1', 4, 1.5],
      ['C|T2', 12, 2.833],
      ['D|T2', 16, 6.5],
    ]);
    expect(s.comps.map((c) => c.tier)).toEqual(['A', 'C', 'D']);
  });
  it('donne la marge d’erreur de chaque place moyenne', () => {
    expect(stats.comps[0].margin).toBeCloseTo(0.828, 3);
  });
  it('compte une seule fois par plateau un emblème porté par deux unités', () => {
    const doubled = (id: string) =>
      match(
        id,
        [1, 2, 3, 4, 5, 6, 7, 8].map((p) =>
          p <= 4
            ? participant(p, [unit('B', ['Blade', 'Bow', 'Shield'], 2), unit('A', ['T1_Emblem']), unit('D', ['T1_Emblem'])], [
                { name: 'T1', num_units: 3, style: 1, tier_current: 1 },
              ])
            : participant(p, [unit('C', ['Blade', 'Bow']), unit('D', [], 3)], [{ name: 'T2', num_units: 2, style: 1, tier_current: 1 }]),
        ),
      );
    const s = computeStats([{ match: doubled('M1') }, { match: doubled('M2') }], game, {
      region: 'euw1',
      rank: 'emerald_plus',
      thresholds: { comp: 2, unitItem: 1, build: 1, emblemSet: 1 },
      now: new Date(Date.UTC(2026, 11, 12)),
    });
    const comp = s.comps.find((c) => c.id === 'B|T1')!;
    expect(comp.emblems.find((e) => e.id === 'T1_Emblem')).toMatchObject({ n: 8 });
  });
  it('donne les combinaisons d’emblèmes', () => {
    expect(stats.emblemSets).toEqual([
      {
        emblems: ['T1_Emblem'],
        comps: [expect.objectContaining({ comp: 'B|T1', n: 8, holders: { T1_Emblem: 'A' }, traitUnits: { T1_Emblem: 2 } })],
      },
    ]);
  });
  it('ne contient aucun identifiant de partie ou de joueur', () => {
    const text = JSON.stringify(stats);
    expect(text).not.toContain('M1');
    expect(text).not.toContain('puuid');
  });
});
