import { describe, expect, it } from 'vitest';
import { stats } from '@/lib/comps';
import { traitById } from '@/lib/game';
import { bestCarriers, bestStep, isTrap, sortRows, type TraitStep } from '@/lib/stat-rows';
import { itemRows, traitRows, traitSteps, unitRows } from '@/lib/stat-tables';

const near = (a: number, b: number, gap = 0.006) => expect(Math.abs(a - b)).toBeLessThan(gap);

describe('tableau des champions', () => {
  const rows = unitRows('fr');

  it('a une ligne par champion, avec un lien vers sa fiche', () => {
    expect(rows).toHaveLength(stats.units.length);
    expect(rows.find((r) => r.name === 'Jax')).toMatchObject({ cost: 2, href: '/stats/champions/jax' });
  });

  it('compare un champion à ceux du même coût : les écarts d’un coût se compensent', () => {
    for (const cost of [1, 2, 3, 4, 5, 7]) {
      const same = rows.filter((r) => r.cost === cost);
      const total = same.reduce((sum, r) => sum + r.n, 0);
      near(same.reduce((sum, r) => sum + r.vsCost * r.n, 0) / total, 0);
    }
  });

  it('donne la moyenne et la fréquence de chaque nombre d’étoiles', () => {
    const jax = rows.find((r) => r.name === 'Jax')!;
    const [one, two, three] = jax.stars;
    expect(three!.avg).toBeLessThan(two!.avg);
    near(one!.share + two!.share + three!.share, 1);
  });

  it('met sur le podium les meilleurs porteurs d’un coût, ou le meilleur de chaque coût', () => {
    const four = bestCarriers(rows, 4);
    expect(four).toHaveLength(5);
    expect(four.every((r) => r.cost === 4 && r.full!.n >= 300)).toBe(true);
    expect(four.map((r) => r.full!.avg)).toEqual(four.map((r) => r.full!.avg).sort((a, b) => a - b));
    const each = bestCarriers(rows, null).map((r) => r.cost);
    expect(each).toEqual([...new Set(each)].sort((a, b) => a - b));
    expect(each).toEqual(expect.arrayContaining([1, 2, 3, 4, 5]));
  });

  it('se trouve par son nom ou par ses traits, sans accent', () => {
    const jax = rows.find((r) => r.name === 'Jax')!;
    expect(jax.keys).toContain('jax');
    expect(jax.keys).toContain('garde du corps');
    expect(jax.keys).toContain('bodyguard');
  });
});

describe('tableau des objets', () => {
  const rows = itemRows('fr');

  it('donne la recette, les meilleurs porteurs et l’effet à nombre d’objets égal', () => {
    const shojin = rows.find((r) => r.name === 'Lance de Shojin')!;
    expect(shojin.recipe.map((c) => c.name)).toHaveLength(2);
    expect(shojin.holders.length).toBeGreaterThan(0);
    expect(shojin.delta).not.toBeNull();
    // Chercher un composant trouve les objets qu'il permet de faire.
    expect(shojin.keys).toContain('larme');
    expect(shojin.keys).toContain('spear of shojin');
  });

  it('range les meilleurs porteurs du plus grand gain au plus petit, avec assez de plateaux pour le dire', () => {
    for (const row of rows) {
      const deltas = row.holders.map((h) => h.delta);
      expect(deltas).toEqual([...deltas].sort((a, b) => a - b));
      expect(row.holders.every((h) => h.n >= 100)).toBe(true);
    }
  });
});

describe('paliers d’un trait', () => {
  const id = [...traitById.values()].find((t) => t.name.fr === 'Garde du corps')!.id;

  it('réunit sous un palier les plateaux qui n’ont pas atteint le suivant', () => {
    const steps = traitSteps(id);
    expect(steps.map((s) => s.min)).toEqual([2, 4, 6]);
    const raw = stats.traits.find((t) => t.id === id)!.tiers;
    const four = raw.filter((t) => t.units === 4 || t.units === 5);
    const n = four.reduce((sum, t) => sum + t.n, 0);
    expect(steps[1].n).toBe(n);
    near(steps[1].avg!, four.reduce((sum, t) => sum + t.avg * t.n, 0) / n);
    expect(steps[1].places.reduce((a, b) => a + b, 0)).toBe(n);
    near(steps.reduce((sum, s) => sum + s.share, 0), 1);
  });

  it('garde un palier que personne n’a atteint, sans moyenne inventée', () => {
    for (const trait of traitRows('fr')) {
      expect(trait.steps.length).toBeGreaterThan(0);
      for (const step of trait.steps) if (step.n === 0) expect(step.avg).toBeNull();
    }
  });
});

describe('lecture des paliers', () => {
  const step = (min: number, n: number, avg: number | null): TraitStep => ({
    min, style: 1, n, avg, top4: 0, win: 0, places: [], share: 0,
  });
  it('signale un palier où s’arrêter est pire qu’au précédent, si l’écart est sûr', () => {
    expect(isTrap([step(2, 5000, 4.47), step(4, 600, 6.35)], 1)).toBe(true);
    expect(isTrap([step(2, 5000, 4.47), step(4, 600, 4.1)], 1)).toBe(false);
    // Quarante plateaux ne suffisent pas à le dire.
    expect(isTrap([step(2, 5000, 4.47), step(4, 40, 4.9)], 1)).toBe(false);
    expect(isTrap([step(2, 5000, 6)], 0)).toBe(false);
  });
  it('ne prend pas pour meilleur palier un coup de chance', () => {
    expect(bestStep([step(2, 5000, 4.4), step(4, 900, 3.9), step(6, 3, 1)])?.min).toBe(4);
    expect(bestStep([step(2, 0, null)])).toBeNull();
  });
});

describe('tri', () => {
  const rows = [
    { id: 'a', x: 2 as number | null },
    { id: 'b', x: null },
    { id: 'c', x: 1 },
  ];
  it('met les valeurs manquantes à la fin, dans les deux sens', () => {
    expect(sortRows(rows, (r) => r.x, 'up').map((r) => r.id)).toEqual(['c', 'a', 'b']);
    expect(sortRows(rows, (r) => r.x, 'down').map((r) => r.id)).toEqual(['a', 'c', 'b']);
  });
});
