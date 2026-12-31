import { describe, expect, it } from 'vitest';
import { game } from '@/lib/game';
import {
  fitSeen,
  forcedSeries,
  NOTHING,
  prismaticAhead,
  readOpening,
  seriesLeft,
  tierOdds,
  writeOpening,
  type AugmentTier,
  type Seen,
} from '@/lib/openings';
import { openingsData } from '@/lib/openings-data';

const data = openingsData('fr');
const series = forcedSeries(data.series, null);
const total = 109;
const sum = (odds: Record<AugmentTier, number>) => odds.silver + odds.gold + odds.prismatic;

describe('rang des trois augments', () => {
  it('sans rien savoir : les parts des 18 séries du jeu', () => {
    const [first, second, third] = tierOdds(series, NOTHING);
    expect(first.silver).toBeCloseTo(28 / total);
    expect(first.gold).toBeCloseTo(71 / total);
    expect(first.prismatic).toBeCloseTo(10 / total);
    for (const odds of [first, second, third]) expect(sum(odds)).toBeCloseTo(1);
  });

  it('le premier renseigne sur les suivants', () => {
    const [first, second, third] = tierOdds(series, ['silver', null, null]);
    expect(first).toEqual({ silver: 1, gold: 0, prismatic: 0 });
    // Après un argent : 28 parts, dont 1 où le deuxième est prismatique et 11 où le troisième l'est.
    expect(second.prismatic).toBeCloseTo(1 / 28);
    expect(third.prismatic).toBeCloseTo(11 / 28);
    expect(third.silver).toBe(0);
  });

  it('chance qu’un augment prismatique soit encore à venir', () => {
    expect(prismaticAhead(series, NOTHING)).toBeCloseTo(52 / total);
    expect(prismaticAhead(series, ['silver', null, null])).toBeCloseTo(11 / 28);
    // Tout est vu : plus rien à venir, même si l'un d'eux était prismatique.
    expect(prismaticAhead(series, ['gold', 'prismatic', 'gold'])).toBe(0);
  });

  it('les séries encore possibles, de la plus à la moins probable', () => {
    const left = seriesLeft(series, ['silver', null, null]);
    expect(left).toHaveLength(5);
    expect(left[0]).toMatchObject({ tiers: ['silver', 'gold', 'gold'] });
    expect(left[0].chance).toBeCloseTo(12 / 28);
    expect(left.reduce((n, s) => n + s.chance, 0)).toBeCloseTo(1);
  });

  it('une rencontre ne change que les augments qu’elle cite', () => {
    const last = forcedSeries(data.series, [null, null, 'prismatic']);
    const odds = tierOdds(last, NOTHING);
    expect(odds[2]).toEqual({ silver: 0, gold: 0, prismatic: 1 });
    expect(odds[0].gold).toBeCloseTo(71 / total);
    expect(prismaticAhead(last, NOTHING)).toBeCloseTo(1);
    // Les séries devenues identiques n'en font qu'une.
    expect(new Set(last.map((s) => s.tiers.join())).size).toBe(last.length);
  });

  it('oublie ce qui est devenu impossible, en gardant le plus tôt', () => {
    expect(fitSeen(series, ['gold', 'prismatic', 'silver'])).toEqual(['gold', 'prismatic', 'silver']);
    expect(fitSeen(series, ['silver', 'prismatic', 'silver'])).toEqual(['silver', 'prismatic', null]);
    const gala = forcedSeries(data.series, ['gold', 'gold', 'gold']);
    expect(fitSeen(gala, ['silver', null, null])).toEqual(NOTHING);
  });
});

describe('l’adresse', () => {
  const read = (text: string) => readOpening(new URLSearchParams(text), data);
  it('garde la rencontre et les rangs vus', () => {
    const asked = { encounter: 'GoldenFinale', seen: ['silver', null, null] as Seen };
    expect(writeOpening(asked)).toBe('r=GoldenFinale&a=s');
    expect(read(writeOpening(asked))).toEqual(asked);
    expect(writeOpening({ encounter: null, seen: [null, 'gold', null] })).toBe('a=-g');
    expect(read('a=-g')).toEqual({ encounter: null, seen: [null, 'gold', null] });
    expect(writeOpening({ encounter: null, seen: NOTHING })).toBe('');
  });
  it('une adresse fausse ouvre la page de départ', () => {
    expect(read('r=Personne&a=xyz9')).toEqual({ encounter: null, seen: NOTHING });
    // La rencontre dit tout Or : un argent vu n'existe pas.
    expect(read('r=GoldenGala&a=s')).toEqual({ encounter: 'GoldenGala', seen: NOTHING });
  });
});

describe('rencontres', () => {
  it('toutes rangées dans une famille, leurs chances font 100 %', () => {
    const all = data.families.flatMap((f) => f.encounters);
    expect(all).toHaveLength(game.encounters.length);
    expect(all.reduce((n, e) => n + e.chance, 0)).toBeCloseTo(1);
    for (const family of data.families) {
      expect(family.chance).toBeCloseTo(family.encounters.reduce((n, e) => n + e.chance, 0));
      expect(family.encounters.every((e) => e.text && e.name)).toBe(true);
    }
  });

  it('chacune a un visage : son champion hôte, ou un signe de ce qu’elle donne', () => {
    for (const e of data.families.flatMap((f) => f.encounters)) expect(e.host ?? e.sign, e.name).toBeTruthy();
    const sign = (id: string) => data.families.flatMap((f) => f.encounters).find((e) => e.id === id)!.sign;
    expect(sign('2CostStart')).toEqual({ cost: 2 });
    expect(sign('RadiantItemEncounter')).toMatchObject({ image: expect.stringMatching(/Radiant\.webp$/) });
  });

  it('dans chaque famille, de la plus à la moins courante', () => {
    for (const { encounters } of data.families) {
      const chances = encounters.map((e) => e.chance);
      expect(chances).toEqual([...chances].sort((a, b) => b - a));
    }
  });

  it('les rangs qu’une rencontre impose sont ceux que dit son texte', () => {
    const word = { silver: 'Argent', gold: 'Or', prismatic: 'Prismatique' };
    for (const encounter of data.families.flatMap((f) => f.encounters)) {
      const tiers = [...new Set((encounter.forced ?? []).filter((tier) => tier !== null))];
      // Le texte cite un rang d'augment si et seulement si la rencontre en impose un.
      const cited = Object.entries(word).filter(([, name]) => new RegExp(`(palier|, | puis )\\s?${name}\\b`).test(encounter.text));
      expect(cited.map(([tier]) => tier).sort(), encounter.name).toEqual(tiers.sort());
    }
  });

  it('« Niveaux au rabais » : l’XP qu’on économise se calcule', () => {
    expect(game.encounters.find((e) => e.id === 'DA_19_CheaperLevels')!.text.fr).toMatch(/2\sXP de moins/);
    // Du niveau 3 au niveau 8 : 6 + 10 + 20 + 36 + 60.
    expect(data.cheaper).toEqual({ from: 3, to: 8, normal: 132, cheap: 122 });
  });
});
