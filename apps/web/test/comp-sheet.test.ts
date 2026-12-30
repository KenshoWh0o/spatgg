import { describe, expect, it } from 'vitest';
import { compById, comps } from '@/lib/comps';
import { compSheet } from '@/lib/comp-sheet';

const jax = compSheet(compById.get('jax-bodyguard')!, 'fr');

describe('fiche d’une compo', () => {
  it('ouvre le plateau du niveau le plus joué et place chaque unité sur une case à elle', () => {
    expect(jax.boards.map((b) => b.level)).toEqual([6, 7, 8, 9, 10]);
    expect(jax.boards[jax.mainBoard].level).toBe(8);
    for (const board of jax.boards) {
      const seats = board.units.map((u) => `${u.row}-${u.col}`);
      expect(new Set(seats).size).toBe(board.units.length);
      expect(board.traits.length).toBeGreaterThan(0);
    }
  });

  it('donne aux porteurs, sur le plateau, leur combinaison la plus jouée', () => {
    const seat = jax.boards[jax.mainBoard].units.find((u) => u.unit.id === 'DA_Jax19')!;
    expect(seat.items.map((i) => i.name).sort()).toEqual(['Détermination du titan', 'Lance de Shojin', 'Soif-de-sang'].sort());
  });

  it('dit ce que vaut la compo quand son carry reste à 2 étoiles', () => {
    const [two, three] = jax.misses[0].stars;
    expect(jax.misses[0].unit.id).toBe('DA_Jax19');
    expect(two).toMatchObject({ star: 2 });
    expect(three).toMatchObject({ star: 3 });
    expect(two.avg).toBeGreaterThan(three.avg + 2);
    expect(two.share + three.share).toBeCloseTo(1, 5);
  });

  it('chiffre le reroll seul et à deux dessus, et plus on est nombreux plus c’est cher', () => {
    const gold = jax.reroll!;
    expect(gold.level).toBe(6);
    expect(gold.alone).toBeGreaterThan(10);
    expect(gold.shared).toBeGreaterThan(gold.alone);
  });

  it('range les composants du plus au moins demandé', () => {
    const counts = jax.components.map((c) => c.perBoard);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(jax.components[0].item.name).toBe('Larme de la déesse');
  });

  it('ne garde que les changements du patch qui touchent ses unités, ses traits ou ses objets', () => {
    for (const change of jax.changes) expect(change.values.length + (change.direction === 'added' ? 1 : 0)).toBeGreaterThan(0);
  });

  it('se construit pour toutes les compos, dans les deux langues', () => {
    for (const comp of comps) {
      for (const locale of ['fr', 'en']) {
        const sheet = compSheet(comp, locale);
        expect(sheet.carriers.length, comp.id).toBeGreaterThan(0);
        expect(sheet.plan.steps.length, comp.id).toBeGreaterThan(3);
        expect(sheet.arts.length, comp.id).toBeGreaterThan(0);
      }
    }
  });
});
