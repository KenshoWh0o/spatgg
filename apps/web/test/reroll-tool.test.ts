import { describe, expect, it } from 'vitest';
import { game } from '@/lib/game';
import { championsInPool, stockFor } from '@/lib/pool';
import { chanceWithGold, computeReroll, expectedGold, goldFor } from '@/lib/reroll';
import {
  axisFor,
  copiesOf,
  fitAsk,
  MAX_GOLD,
  neededCopies,
  plansFor,
  readAsk,
  reach,
  startAsk,
  turningPoint,
  unitOf,
  usefulPlans,
  verdict,
  writeAsk,
  type Ask,
} from '@/lib/reroll-tool';
import { comps } from '@/lib/comps';
import { compSheet } from '@/lib/comp-sheet';
import { rollData, rollHref } from '@/lib/reroll-data';

const data = rollData('fr');
const ask = (slug: string, more: Partial<Ask> = {}): Ask => fitAsk({ ...startAsk(unitOf(slug, data)!, data), ...more }, data);
const read = (text: string) => readAsk(new URLSearchParams(text), data);

describe('réserve d’un coût', () => {
  it('un champion à débloquer rejoint la réserve de son coût une fois débloqué', () => {
    const jax = game.champions.find((c) => c.name.fr === 'Jax')!;
    const lulu = game.champions.find((c) => c.name.fr === 'Lulu')!;
    expect(stockFor(jax)).toEqual({ copies: 25, champions: championsInPool[2] });
    expect(stockFor(lulu)).toEqual({ copies: 25, champions: championsInPool[2] + 1 });
  });

  it('un champion à 7 PO compte comme un légendaire : 9 exemplaires, tiré avec les 5 PO', () => {
    const baron = game.champions.find((c) => c.cost === 7)!;
    expect(stockFor(baron)).toEqual({ copies: 9, champions: championsInPool[5] + 1 });
  });
});

describe('or qu’il faut', () => {
  const result = computeReroll(
    { costOdds: 0.4, copiesPerChampion: 25, championsInPool: 13, owned: 5, takenByOthers: 0, otherSameCostTaken: 0, targetCopies: 9 },
    300,
  );
  it('donne le plus petit budget qui atteint la chance demandée', () => {
    const gold = goldFor(result, 4, 0.5, 2)!;
    expect(chanceWithGold(result, 4, gold, 2)).toBeGreaterThanOrEqual(0.5);
    expect(chanceWithGold(result, 4, gold - 1, 2)).toBeLessThan(0.5);
  });
  it('null quand même un budget énorme n’y arrive pas', () => {
    const rare = computeReroll(
      { costOdds: 0.01, copiesPerChampion: 9, championsInPool: 8, owned: 0, takenByOthers: 0, otherSameCostTaken: 0, targetCopies: 9 },
      300,
    );
    expect(goldFor(rare, 9, 0.9, 5)).toBeNull();
  });
});

describe('question posée à l’outil', () => {
  it('part de ce que les joueurs font : 3 étoiles si on le monte souvent, au niveau où son coût sort le plus', () => {
    expect(ask('jax')).toMatchObject({ goal: 3, owned: 5, level: 6, gold: 50, others: 0, out: 0, xp: 0 });
    expect(ask('vladimir').goal).toBe(2);
    expect(unitOf('draven', data)).toMatchObject({ goal: 3, cost: 3 });
    expect(ask('draven').level).toBe(7);
  });

  it('l’adresse accepte le nom ou l’identifiant du champion', () => {
    const jax = unitOf('jax', data)!;
    expect(read('unit=jax').unit).toBe(jax.id);
    expect(read(`unit=${jax.id}&level=7`)).toMatchObject({ unit: jax.id, level: 7 });
  });

  it('une adresse vide ou fausse ouvre le champion le plus souvent monté en 3 étoiles', () => {
    expect(read('').unit).toBe(data.popular[0]);
    expect(read('unit=personne&level=99&gold=-4&owned=abc&goal=8')).toEqual({ ...startAsk(unitOf(data.popular[0], data)!, data), level: 10, gold: 0 });
  });

  it('l’adresse redonne la même question, et ne garde que ce qui change', () => {
    const one = ask('jax', { owned: 6, level: 7, xp: 12, gold: 34, others: 3, out: 20 });
    expect(read(writeAsk(one, data))).toEqual(one);
    expect(writeAsk(ask('jax'), data)).toBe('unit=jax');
    expect(writeAsk(ask('jax', { gold: 30 }), data)).toBe('unit=jax&gold=30');
  });

  it('ramène chaque réglage dans ce qui existe', () => {
    const jax = ask('jax', { goal: 2, owned: 8 });
    expect(jax.owned).toBe(2);
    expect(ask('jax', { owned: 8, others: 99 }).others).toBe(25 - 8);
    expect(ask('jax', { level: 10, xp: 40 }).xp).toBe(0);
    expect(ask('jax', { level: 7, xp: 999 }).xp).toBe(game.shop.xpToNext[7] - 2);
    expect(ask('jax', { gold: 9999 }).gold).toBe(MAX_GOLD);
  });

  it('compte les exemplaires : 1, 3 puis 9', () => {
    expect([1, 2, 3].map((g) => copiesOf(g as 1 | 2 | 3))).toEqual([1, 3, 9]);
    expect(neededCopies(ask('jax'))).toBe(4);
  });
});

describe('relancer ou monter', () => {
  it('compare le niveau actuel aux deux suivants, XP payée', () => {
    const plans = plansFor(ask('jax', { level: 6, xp: 0, gold: 60 }), data);
    expect(plans.map((p) => p.level)).toEqual([6, 7, 8]);
    // Du 6 au 7 il manque 36 XP : 36 PO, puis 60 de plus pour le 8.
    expect(plans.map((p) => p.xpGold)).toEqual([0, 36, 96]);
    expect(plans.map((p) => p.left)).toEqual([60, 24, 0]);
    expect(plans[2].chance).toBe(0);
  });

  it('l’XP s’achète par quatre', () => {
    // 36 − 6 = 30 XP : huit achats, 32 PO.
    expect(plansFor(ask('jax', { level: 6, xp: 6 }), data)[1].xpGold).toBe(32);
  });

  it('monter de deux niveaux ne s’affiche que si c’est parfois meilleur que d’un seul', () => {
    const levels = (one: Ask) => usefulPlans(plansFor(one, data), one, data).map((p) => p.level);
    // Un 2 PO sort de moins en moins après le niveau 6 ; un 5 PO passe de 3 % au niveau 8 à 15 % au 9.
    expect(levels(ask('jax', { level: 6 }))).toEqual([6, 7]);
    expect(levels(ask('vladimir', { level: 7 }))).toEqual([7, 8, 9]);
  });

  it('au niveau 10, il n’y a plus rien à monter', () => {
    expect(plansFor(ask('jax', { level: 10 }), data)).toHaveLength(1);
  });

  it('dit de relancer quand le niveau suivant a moins de chances', () => {
    expect(verdict(ask('jax', { level: 6, gold: 60 }), data)).toMatchObject({ kind: 'now' });
  });

  it('dit de monter d’abord quand c’est mieux, XP comprise', () => {
    // Au niveau 6, 25 % de 3 PO ; au 7, 43 % : avec beaucoup d’or, les 36 PO d’XP sont rentables.
    expect(verdict(ask('draven', { level: 6, gold: 120, goal: 3, owned: 5 }), data)).toMatchObject({ kind: 'up', level: 7 });
  });

  it('dit quand l’or ne suffit même pas à acheter, ou que rien n’est jouable', () => {
    expect(verdict(ask('draven', { gold: 10, owned: 5 }), data)).toMatchObject({ kind: 'poor', min: 14 });
    expect(verdict(ask('jax', { owned: 5, others: 18 }), data)).toMatchObject({ kind: 'pool', remaining: 2, needed: 4 });
    expect(verdict(ask('vladimir', { level: 5 }), data).kind).toBe('level');
  });

  it('dit que c’est trop court quand personne n’a une chance sur dix', () => {
    const v = verdict(ask('jax', { owned: 3, gold: 30 }), data);
    expect(v.kind).toBe('short');
    if (v.kind !== 'short') return;
    const at = plansFor(ask('jax', { owned: 3, gold: v.half! }), data);
    expect(Math.max(...at.map((p) => p.chance))).toBeGreaterThanOrEqual(0.5);
  });

  it('trouve l’or à partir duquel monter d’abord devient meilleur', () => {
    const one = ask('draven', { level: 6 });
    const turn = turningPoint(one, data)!;
    const chances = (gold: number) => plansFor({ ...one, gold }, data).map((p) => p.chance);
    expect(chances(turn)[1]).toBeGreaterThan(chances(turn)[0]);
    expect(chances(turn - 10)[1]).toBeLessThan(chances(turn - 10)[0]);
    // Un 2 PO sort moins au niveau 7 qu’au 6 : monter n’est jamais meilleur.
    expect(turningPoint(ask('jax', { level: 6 }), data)).toBeNull();
  });
});

describe('dessin', () => {
  it('chaque exemplaire qui manque a sa chance, de la plus grande à la plus petite', () => {
    const one = ask('jax', { gold: 60 });
    const chances = reach(one, plansFor(one, data)[0], data);
    expect(chances).toHaveLength(4);
    for (let i = 1; i < chances.length; i++) expect(chances[i]).toBeLessThan(chances[i - 1]);
    expect(chances[3]).toBeCloseTo(plansFor(one, data)[0].chance, 10);
  });

  it('l’axe va assez loin pour montrer 90 % et l’or choisi, sans changer à chaque PO', () => {
    const one = ask('jax');
    const top = axisFor(one, data);
    expect(top % 50).toBe(0);
    expect(goldFor(plansFor(one, data)[0].result, 4, 0.9, 2)!).toBeLessThanOrEqual(top);
    expect(axisFor({ ...one, gold: 390 }, data)).toBe(400);
  });
});

describe('données de l’outil', () => {
  it('montre les 94 champions, une adresse chacun', () => {
    expect(data.units).toHaveLength(94);
    expect(new Set(data.units.map((u) => u.slug)).size).toBe(94);
  });
  it('met devant ceux que les joueurs finissent le plus souvent en 3 étoiles', () => {
    const names = data.popular.map((id) => data.units.find((u) => u.id === id)!.name);
    expect(names.slice(0, 2)).toEqual(['Séraphine', 'Jax']);
    expect(names.length).toBeGreaterThanOrEqual(8);
  });
  it('dit combien d’adversaires le jouent d’habitude', () => {
    const jax = unitOf('jax', data)!;
    expect(jax.rivals).toBeCloseTo(0.10991 * 7, 2);
  });
});

describe('où on le joue', () => {
  it('les compos du champion, de la plus à la moins jouée, avec leur nom et leur place', () => {
    const [first, ...rest] = unitOf('jax', data)!.comps;
    expect(first).toBe('jax-bodyguard');
    expect(data.comps[first]).toMatchObject({ lead: 'Jax', trait: 'Garde du corps', tier: 'S' });
    expect(rest.length).toBeLessThanOrEqual(3);
  });

  it('la place écrite à côté du nom est celle de Méta, pas celle des seuls plateaux où il est', () => {
    for (const { id, avg } of comps) if (data.comps[id]) expect(data.comps[id].avg, id).toBe(avg);
  });

  it('l’anglais a ses propres noms', () => {
    expect(rollData('en').comps['jax-bodyguard']).toMatchObject({ lead: 'Jax', trait: 'Bodyguard' });
  });
});

describe('venir d’une autre page', () => {
  it('un champion s’ouvre sur ce que font les joueurs : l’adresse reste courte', () => {
    expect(rollHref({ unit: unitOf('jax', data)!.id })).toBe('/tools/reroll?unit=jax');
  });

  it('chaque fiche de compo ouvre l’outil sur sa propre question, et l’outil répond le même prix', () => {
    const priced = comps.flatMap((comp) => compSheet(comp, 'fr').reroll ?? []);
    expect(priced.length).toBeGreaterThan(20);
    for (const { unit, level, owned, target, alone } of priced) {
      const goal = target === 9 ? 3 : 2;
      const asked = read(rollHref({ unit, level, owned, goal }).split('?')[1]);
      expect(asked).toMatchObject({ unit, level, owned, goal });
      const [now] = plansFor(asked, data);
      if (now.result.status !== 'ok') throw new Error('calcul impossible');
      expect(Math.round(expectedGold(now.result, unitOf(unit, data)!.cost))).toBe(alone);
    }
  });
});
