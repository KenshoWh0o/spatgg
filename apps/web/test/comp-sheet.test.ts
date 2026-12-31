import { describe, expect, it } from 'vitest';
import { listComps } from '@/lib/comp-list';
import { compRows } from '@/lib/comp-rows';
import { compById, comps, compTeamCode, ranking } from '@/lib/comps';
import { compSheet } from '@/lib/comp-sheet';
import { itemById, traitById } from '@/lib/game';
import { oddsAt } from '@/lib/pool';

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

  it('montre les chances du coût que le style dit de chercher, pas celui de l’unité de tête', () => {
    // K'Santé coûte 3 PO, mais sa compo monte vers les unités à 4 PO.
    expect(compSheet(compById.get('ksante-heartsteel')!, 'fr').odds.cost).toBe(4);
    for (const comp of comps) {
      const { odds, plan, style } = compSheet(comp, 'fr');
      expect(odds.cost, comp.id).toBe(Number(/\d/.exec(style)![0]));
      for (const { level } of plan.steps) expect(odds.at[level], `${comp.id}, niveau ${level}`).toBeCloseTo(oddsAt(level)[odds.cost - 1] / 100, 6);
    }
  });

  it('donne à chaque niveau son propre code d’équipe', () => {
    for (const comp of comps) {
      const { boards } = compSheet(comp, 'fr');
      boards.forEach((board, i) => expect(board.code, `${comp.id}, niveau ${board.level}`).toBe(compTeamCode({ boards: [comp.boards[i]] })));
    }
    expect(new Set(jax.boards.map((b) => b.code)).size).toBeGreaterThan(1);
  });

  it('sait quelles unités un trait éclaire : autant que le trait en compte', () => {
    for (const comp of comps) {
      for (const board of compSheet(comp, 'fr').boards) {
        for (const { trait, count } of board.traits) {
          const lit = new Set(board.units.filter((u) => u.traits.includes(trait.id)).map((u) => u.unit.id));
          expect(lit.size, `${comp.id}, ${trait.name}`).toBeGreaterThan(0);
          // K/DA compte les étoiles : ses unités sont moins nombreuses que son compte.
          if (!traitById.get(trait.id)!.countsStars) expect(lit.size, `${comp.id}, ${trait.name}`).toBe(count);
        }
      }
    }
  });

  it('sait de quoi chaque objet est fait : un composant éclaire les objets qu’il fait', () => {
    for (const comp of comps) {
      const { carriers, components } = compSheet(comp, 'fr');
      const shown = carriers.flatMap((c) => [...c.builds.flatMap((b) => b.items), ...c.items.map((i) => i.item)]);
      for (const item of shown) expect(item.from ?? null, item.name).toEqual(itemById.get(item.id)!.recipe);
      // Le composant le plus demandé sert forcément à un objet montré.
      expect(shown.some((item) => item.from?.includes(components[0].item.id)), comp.id).toBe(true);
    }
  });

  it('un porteur sans trio assez joué garde ses objets les plus portés, du plus au moins porté', () => {
    const alone = comps.flatMap((comp) => compSheet(comp, 'fr').carriers.filter((c) => !c.builds.length));
    expect(alone.length).toBe(16);
    for (const { items } of alone) expect(items.map((i) => i.rate)).toEqual(items.map((i) => i.rate).sort((a, b) => b - a));
    // Un seul est trop rare pour qu'on dise quoi que ce soit.
    expect(alone.filter((c) => !c.items.length).map((c) => c.unit.name)).toEqual(['Graves']);
  });

  it('range les compos comme Méta : « 1 sur 42 » dit la même chose sur la fiche et dans la liste', () => {
    const list = listComps(compRows('fr').rows, { filter: 'all', sort: 'avg' }).list;
    expect(ranking).toEqual(list.map((row) => row.id));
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
