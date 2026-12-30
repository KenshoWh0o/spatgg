import { describe, expect, it } from 'vitest';
import { comps } from '@/lib/comps';
import { lineup } from '@/lib/lineup';

describe('affiche de l’accueil', () => {
  const groups = lineup('fr');

  it('garde toutes les compos, du tier S au tier D, dans l’ordre de la méta', () => {
    expect(groups.map((g) => g.tier)).toEqual(['S', 'A', 'B', 'C', 'D']);
    expect(groups.flatMap((g) => g.comps.map((c) => c.id))).toEqual(comps.map((c) => c.id));
  });

  it('donne à chaque nom ce que montre l’écran : illustration, chiffres, plateau et code', () => {
    const jax = groups[0].comps[0];
    expect(jax).toMatchObject({ id: 'jax-bodyguard', lead: 'Jax', trait: 'Garde du corps', tier: 'S' });
    expect(jax.art.art).toMatch(/\/art\//);
    expect(jax.units.length).toBeGreaterThan(6);
    expect(jax.code).toBeTruthy();
    expect(jax.places).toHaveLength(8);
  });
});
