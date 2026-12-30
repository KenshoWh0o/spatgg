import { describe, expect, it } from 'vitest';
import type { GameData } from '@spatgg/game-data';
import {
  Acc,
  computeStats,
  emblemTraitOf,
  indexGame,
  itemRole,
  margin95,
  playStyleOf,
  subsets,
  toBoard,
  type RawMatch,
  type RawParticipant,
} from '../src';

const names = (en: string) => ({ fr: en, en });
const game = {
  meta: { set: 19, patch: '19.2' },
  champions: [
    { id: 'A', cost: 1, name: names('Annie') },
    { id: 'B', cost: 4, name: names('Bard') },
    { id: 'C', cost: 4, name: names('Camille') },
    { id: 'D', cost: 2, name: names('Draven') },
    { id: 'E', cost: 2, name: names('Ekko') },
    { id: 'F', cost: 3, name: names('Fiora') },
  ],
  traits: [
    { id: 'T1', unique: false, name: names('Jazz'), tiers: [{ minUnits: 2 }, { minUnits: 4 }] },
    { id: 'T2', unique: false, name: names('Rock') },
    { id: 'U', unique: true, name: names('Solo') },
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
  it('calcule moyenne, top 4, victoires, fréquence et répartition des places', () => {
    const a = new Acc();
    for (const p of [1, 4, 5, 8]) a.add(p);
    expect(a.spread(8)).toEqual({ n: 4, avg: 4.5, top4: 0.5, win: 0.25, pick: 0.5, places: [1, 0, 0, 1, 1, 0, 0, 1] });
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

describe('style de jeu et combinaisons', () => {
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
  const T1: RawParticipant['traits'] = [{ name: 'T1', num_units: 2, style: 1, tier_current: 1 }];
  const T2: RawParticipant['traits'] = [{ name: 'T2', num_units: 2, style: 1, tier_current: 1 }];
  /** Compo Bard : elle finit 1re, 2e, 3e et 8e (carry sans objet). Compo Camille : de la 4e à la 7e. */
  const bard = (p: number) =>
    p === 8
      ? participant(p, [unit('B', [], 1), unit('A'), unit('E')], [])
      : participant(p, [unit('B', ['Blade', 'Bow', 'Shield'], 2), unit('A', ['T1_Emblem']), unit('E')], T1);
  const camille = (p: number) => participant(p, [unit('C', ['Blade', 'Bow'], 2), unit('D', [], 3), unit('F')], T2);
  const lobby = (id: string) =>
    match(
      id,
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) => (p <= 3 || p === 8 ? bard(p) : camille(p))),
    );
  const options = {
    region: 'euw1',
    rank: 'emerald_plus',
    now: new Date(Date.UTC(2026, 11, 12)),
    minBoards: 4,
    minima: { build: 1, lever: 1, level: 1 },
    minElement: 1,
    minEmblemSet: 1,
    archetypes: { step: 1, minNeighbors: 2 },
  };
  const { stats, archetypes } = computeStats([{ match: lobby('M1'), seed: 'master_plus' }, { match: lobby('M2') }], game, options);

  it('compte parties, plateaux et graines', () => {
    expect(stats.meta).toMatchObject({ patch: '19.2', games: 2, boards: 16, seeds: { master_plus: 1, unknown: 1 }, previous: null });
  });
  it('range tous les plateaux : compos, compos trop rares et non classés font le total', () => {
    const stranger = match('M3', [1, 2, 3, 4, 5, 6, 7, 8].map((p) => (p === 1 ? participant(p, [unit('F', ['Blade', 'Bow', 'Shield'])]) : camille(p))));
    const { stats: s } = computeStats([{ match: lobby('M1') }, { match: lobby('M2') }, { match: stranger }], game, { ...options, minBoards: 9 });
    const shown = s.comps.reduce((sum, c) => sum + c.n, 0);
    expect(s.meta).toMatchObject({ rare: { comps: 1, boards: 8 }, unclassified: 1 });
    expect(shown + s.meta.rare.boards + s.meta.unclassified).toBe(s.meta.boards);
  });
  it('trouve les compos avec leurs parties perdues, et leur donne une adresse', () => {
    expect(stats.comps.map((c) => [c.id, c.n, c.avg])).toEqual([
      ['bard-jazz', 8, 3.5],
      ['camille-rock', 8, 5.5],
    ]);
    expect(stats.comps[0].places).toEqual([2, 2, 2, 0, 0, 0, 0, 2]);
    expect(stats.comps[0].contested).toEqual([{ players: 3, n: 8, avg: 3.5 }]);
  });
  it('donne les stats des unités : étoiles, objets, compos', () => {
    const b = stats.units.find((u) => u.id === 'B')!;
    expect(b).toMatchObject({ n: 8, avg: 3.5, win: 0.25, pick: 0.5, full: { n: 6, avg: 2 } });
    expect(b.byStar).toEqual([
      { star: 1, n: 2, avg: 8 },
      { star: 2, n: 6, avg: 2 },
    ]);
    expect(b.builds).toEqual([{ items: ['Blade', 'Bow', 'Shield'], n: 6, avg: 2, rate: 1 }]);
    expect(b.comps).toEqual([{ id: 'bard-jazz', n: 8, avg: 3.5, freq: 1 }]);
  });
  it('mesure l’effet propre d’un objet : même porteur, même nombre d’objets', () => {
    // Fiora, un objet : 4e avec Blade, 6e avec Bow. Moyenne de Fiora à un objet : 5 → Blade −1, Bow +1.
    const duel = match(
      'M4',
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) => participant(p, p === 4 ? [unit('F', ['Blade'])] : p === 6 ? [unit('F', ['Bow'])] : [unit('A')])),
    );
    const { stats: s } = computeStats([{ match: duel }], game, options);
    expect(s.items.map((i) => [i.id, i.delta])).toEqual([
      ['Blade', -1],
      ['Bow', 1],
    ]);
  });
  it('donne les traits par palier et les compos qui les jouent', () => {
    expect(stats.traits.find((t) => t.id === 'T1')).toMatchObject({
      tiers: [{ units: 2, style: 1, n: 6, avg: 2 }],
      comps: [{ id: 'bard-jazz', n: 6, avg: 2, freq: 0.75 }],
    });
  });
  it('donne les combinaisons d’emblèmes', () => {
    expect(stats.emblemSets).toEqual([
      { emblems: ['T1_Emblem'], comps: [{ id: 'bard-jazz', n: 6, avg: 2, delta: -6, holders: ['A'], tiers: [2] }] },
    ]);
  });
  it('mesure l’effet d’une combinaison d’emblèmes à niveau de joueur égal', () => {
    // Avec l’emblème : 1er au niveau 9, 3e au niveau 7. Sans : 2e au niveau 9, 8e au niveau 7. Écart : (−1 − 5) / 2 = −3.
    const plan: Record<number, [level: number, emblem: boolean]> = { 1: [9, true], 2: [9, false], 3: [7, true], 8: [7, false] };
    const game4 = match(
      'M6',
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) => {
        const [level, emblem] = plan[p] ?? [5, false];
        return { ...participant(p, plan[p] ? [unit('B', emblem ? ['T1_Emblem'] : []), unit('A')] : [unit('C')], plan[p] ? T1 : []), level };
      }),
    );
    const { stats: s } = computeStats([{ match: game4 }], game, { ...options, minEmblemSet: 1 });
    expect(s.emblemSets[0].comps[0]).toMatchObject({ n: 2, avg: 2, delta: -3 });
  });
  it('dit le palier que le trait de l’emblème atteint le plus souvent, 0 s’il reste inactif', () => {
    const trait = (units: number): RawParticipant['traits'] => [{ name: 'T1', num_units: units, style: 1, tier_current: 1 }];
    // Quatre plateaux avec l'emblème : 4, 5 et 4 champions du trait, puis un plateau où il n'est pas actif.
    const plan: Record<number, RawParticipant['traits']> = { 1: trait(4), 2: trait(5), 3: trait(4), 4: [] };
    const seen = match(
      'M7',
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) => participant(p, [unit('B', p <= 4 ? ['T1_Emblem'] : []), unit('A')], plan[p] ?? [])),
    );
    const tiers = (inputs: RawMatch) => computeStats([{ match: inputs }], game, { ...options, minEmblemSet: 1 }).stats.emblemSets[0].comps[0].tiers;
    expect(tiers(seen)).toEqual([4]);
    const idle = match('M8', [1, 2, 3, 4, 5, 6, 7, 8].map((p) => participant(p, [unit('B', ['T1_Emblem']), unit('A')])));
    expect(tiers(idle)).toEqual([0]);
  });
  it('compte deux fois le même emblème comme une combinaison à part, sur deux porteurs', () => {
    const twice = match(
      'M9',
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) => participant(p, [unit('B', p <= 4 ? ['T1_Emblem'] : []), unit('A', p <= 2 ? ['T1_Emblem'] : [])])),
    );
    const { stats: s } = computeStats([{ match: twice }], game, { ...options, minEmblemSet: 1 });
    expect(s.emblemSets.map((set) => [set.emblems, set.comps[0].n, set.comps[0].holders])).toEqual([
      [['T1_Emblem'], 4, ['B']],
      [['T1_Emblem', 'T1_Emblem'], 2, ['A', 'B']],
    ]);
  });
  it('compte une seule fois par plateau un objet porté par deux unités', () => {
    const doubled = match(
      'M5',
      [1, 2, 3, 4, 5, 6, 7, 8].map((p) => participant(p, [unit('B', ['T1_Emblem']), unit('A', ['T1_Emblem'])], T1)),
    );
    const { stats: s } = computeStats([{ match: doubled }], game, options);
    expect(s.items.find((i) => i.id === 'T1_Emblem')).toMatchObject({ n: 8, avg: 4.5 });
  });
  it('mesure le patch précédent avec les mêmes compos', () => {
    const before = [{ match: lobby('P1') }];
    const { stats: s } = computeStats([{ match: lobby('M1') }, { match: lobby('M2') }], game, { ...options, previous: { patch: '19.1', inputs: before } });
    expect(s.meta.previous).toMatchObject({ patch: '19.1', games: 1, boards: 8 });
    expect(s.comps[0].previous).toEqual({ n: 4, avg: 3.5, pick: 0.5 });
    expect(s.units.find((u) => u.id === 'C')?.previous).toEqual({ n: 4, avg: 5.5, pick: 0.5 });
    expect(s.items.find((i) => i.id === 'Blade')?.previous).toMatchObject({ n: 7 });
    expect(s.traits.find((t) => t.id === 'T2')?.previous).toEqual({ n: 4, avg: 5.5, pick: 0.5 });
  });
  it('garde les centres des compos pour reconnaître les parties d’un joueur', () => {
    expect(archetypes.patch).toBe('19.2');
    expect(archetypes.comps.map((c) => c.id).sort()).toEqual(['bard-jazz', 'camille-rock']);
  });
  it('ne contient aucun identifiant de partie ou de joueur', () => {
    const text = JSON.stringify(stats);
    expect(text).not.toContain('M1');
    expect(text).not.toContain('puuid');
  });
});
