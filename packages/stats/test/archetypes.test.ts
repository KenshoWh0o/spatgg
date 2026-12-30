import { describe, expect, it } from 'vitest';
import { assignBoard, boardVector, findArchetypes, type Board } from '../src';

type U = Board['units'][number];
const unit = (id: string, cost: number, star = 2, completed = 0): U => ({
  id,
  cost,
  star,
  items: [],
  completed,
  offensive: completed,
});
const board = (units: U[], placement = 4): Board => ({ placement, level: 8, lastRound: 30, units, traits: [], emblems: [] });

/** Cœur d'une compo : un carry, un tank et cinq unités sans objet. */
const core = (carry: string, tank: string, rest: string[], placement: number, carryItems = 3) =>
  board([unit(carry, 4, 2, carryItems), unit(tank, 4, 2, 3), ...rest.map((id) => unit(id, 2))], placement);
const POP = ['p1', 'p2', 'p3', 'p4', 'p5'];
const ROCK = ['r1', 'r2', 'r3', 'r4', 'r5'];
const drop = (list: string[], k: number) => list.filter((_, i) => i !== k % list.length);

/** 60 plateaux « pop » et 60 « rock », même carry, une unité différente d'un plateau à l'autre. */
const sample = Array.from({ length: 120 }, (_, i) =>
  i % 2 === 0 ? core('star', 'wall', drop(POP, i / 2), (i % 8) + 1) : core('star', 'shield', drop(ROCK, i), (i % 8) + 1),
);
const params = { step: 1, minNeighbors: 5 };

describe('vecteur d’un plateau', () => {
  const weights = (b: Board) => boardVector(b);
  it('pèse chaque unité : objets terminés, 3 étoiles bon marché, unités à 5 PO légères', () => {
    const v = weights(board([unit('a', 4, 2, 3), unit('b', 1, 3, 0), unit('c', 5, 2, 2), unit('d', 4, 3, 0)]));
    const raw = { a: 4, b: 2.5, c: 0.4 + 0.3 * 2, d: 1 };
    const norm = Math.hypot(...Object.values(raw));
    for (const [id, w] of Object.entries(raw)) expect(v.get(id)).toBeCloseTo(w / norm, 10);
  });
  it('compte une unité en double une seule fois, avec son meilleur poids', () => {
    const v = weights(board([unit('a', 2, 1, 0), unit('a', 2, 2, 2)]));
    expect(v.get('a')).toBeCloseTo(1, 10);
    expect(v.size).toBe(1);
  });
  it('rend un vecteur vide pour un plateau vide', () => {
    expect(weights(board([])).size).toBe(0);
  });
});

describe('regroupement des plateaux', () => {
  const found = findArchetypes(sample, params);
  it('sépare deux compos qui ont le même carry mais pas le même cœur', () => {
    expect(found).toHaveLength(2);
    const pop = assignBoard(core('star', 'wall', POP, 1), found);
    const rock = assignBoard(core('star', 'shield', ROCK, 1), found);
    expect(pop).not.toBeNull();
    expect(rock).not.toBeNull();
    expect(pop).not.toBe(rock);
  });
  it('range une partie perdue avec les parties gagnées de la même compo', () => {
    const won = assignBoard(core('star', 'wall', POP, 1), found);
    // Dernier du lobby : carry resté à un objet, deux unités manquantes.
    const lost = core('star', 'wall', POP.slice(0, 3), 8, 1);
    expect(assignBoard(lost, found)).toBe(won);
  });
  it('laisse non classé un plateau qui ne ressemble à rien', () => {
    expect(assignBoard(board([unit('x', 4, 2, 3), unit('y', 3), unit('z', 2)]), found)).toBeNull();
    expect(assignBoard(board([]), found)).toBeNull();
  });
  it('donne le même résultat à chaque calcul', () => {
    expect(findArchetypes(sample, params)).toEqual(found);
  });
  it('ignore les plateaux isolés : il faut assez de voisins pour faire une compo', () => {
    const odd = core('solo', 'mur', ['s1', 's2', 's3', 's4', 's5'], 1);
    expect(findArchetypes([...sample, odd], params)).toHaveLength(2);
  });
  it('met la compo la plus jouée en premier', () => {
    const more = [...sample, ...sample.filter((_, i) => i % 2 === 1)];
    const list = findArchetypes(more, params);
    expect(assignBoard(core('star', 'shield', ROCK, 1), list)).toBe(0);
  });
  it('sait se passer de toute partie', () => {
    expect(findArchetypes([], params)).toEqual([]);
  });
});
