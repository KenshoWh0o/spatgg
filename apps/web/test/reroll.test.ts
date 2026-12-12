import { describe, expect, it } from 'vitest';
import { chanceWithGold, computeReroll, expectedGold, shopsFor, type RerollInput } from '@/lib/reroll';

// Niveau 7, unité à 3 PO : 43 % par case, 18 copies, 14 champions (valeurs du set 19, données communautaires).
const base: RerollInput = {
  costOdds: 0.43,
  copiesPerChampion: 18,
  championsInPool: 14,
  owned: 0,
  takenByOthers: 0,
  otherSameCostTaken: 0,
  targetCopies: 3,
};

describe('calculateur de reroll', () => {
  it('donne la probabilité par case : % du coût × copies restantes / stock restant', () => {
    const r = computeReroll(base);
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect(r.perSlot).toBeCloseTo((0.43 * 18) / 252, 10);
    expect(r.perShop).toBeCloseTo(1 - (1 - (0.43 * 18) / 252) ** 5, 10);
    // Après une boutique, « au moins 1 copie » = au moins une case sur 5.
    expect(r.atLeast[0][1]).toBeCloseTo(r.perShop, 10);
  });

  it('a des chances qui montent avec les boutiques et baissent avec le nombre de copies voulu', () => {
    const r = computeReroll({ ...base, targetCopies: 9 });
    if (r.status !== 'ok') throw new Error(r.status);
    for (const row of r.atLeast) for (let s = 1; s < row.length; s++) expect(row[s]).toBeGreaterThanOrEqual(row[s - 1]);
    for (let k = 1; k < r.atLeast.length; k++)
      for (let s = 0; s < r.atLeast[k].length; s++) expect(r.atLeast[k][s]).toBeLessThanOrEqual(r.atLeast[k - 1][s] + 1e-12);
  });

  it('baisse quand d’autres joueurs ont des copies, monte quand le stock du coût se vide', () => {
    const ref = computeReroll(base);
    const contested = computeReroll({ ...base, takenByOthers: 6 });
    const thinned = computeReroll({ ...base, otherSameCostTaken: 60 });
    if (ref.status !== 'ok' || contested.status !== 'ok' || thinned.status !== 'ok') throw new Error();
    expect(contested.perSlot).toBeLessThan(ref.perSlot);
    expect(thinned.perSlot).toBeGreaterThan(ref.perSlot);
  });

  it('reconnaît les cas sans calcul', () => {
    expect(computeReroll({ ...base, owned: 3 }).status).toBe('done');
    expect(computeReroll({ ...base, costOdds: 0 })).toMatchObject({ status: 'impossible', reason: 'level' });
    expect(computeReroll({ ...base, targetCopies: 9, takenByOthers: 12 })).toMatchObject({
      status: 'impossible',
      reason: 'pool',
      remaining: 6,
    });
  });

  it('garde l’or des achats : avec 6 PO pour 3 copies à 3 PO, aucune relance n’est possible', () => {
    const r = computeReroll(base);
    expect(shopsFor(9, 3, 3)).toBe(0);
    expect(chanceWithGold(r, 3, 9, 3)).toBe(0);
    expect(chanceWithGold(r, 1, 50, 3)).toBeGreaterThan(chanceWithGold(r, 1, 20, 3));
  });

  it('donne une moyenne d’or cohérente avec la probabilité par case', () => {
    // Une seule copie voulue : nombre de boutiques géométrique, moyenne = 1 / perShop.
    const r = computeReroll({ ...base, targetCopies: 1 });
    if (r.status !== 'ok') throw new Error();
    expect(r.expectedShops).toBeCloseTo(1 / r.perShop, 3);
    expect(r.expectedExact).toBe(true);
    expect(expectedGold(r, 3)).toBeCloseTo((2 / r.perShop) + 3, 2);
  });
});
