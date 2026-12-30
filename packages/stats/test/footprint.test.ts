import { describe, expect, it } from 'vitest';
import type { Board, Comp } from '../src';
import { AXES, buildReference, measure, placeIn, playedGame, type PlayedGame } from '../src/footprint';

const game = (place: number, over: Partial<PlayedGame> = {}): PlayedGame => ({
  place,
  level: 8,
  comp: 'jax-bodyguard',
  threeStars: 0,
  highCost: 0,
  carried: 6,
  fitting: 3,
  ...over,
});

describe('empreinte de jeu : mesures', () => {
  it('mesure la régularité sur toutes les parties et la conversion sur les top 4 seulement', () => {
    const m = measure([game(1), game(3), game(4), game(7)]);
    expect(m.steady).toEqual({ value: 0.75, n: 4 });
    expect(m.closing!.value).toBeCloseTo(1 / 3);
    expect(m.closing!.n).toBe(3);
  });

  it('ne dit rien d’un axe sans observation', () => {
    expect(measure([]).steady).toBeNull();
    expect(measure([game(8), game(7)]).closing).toBeNull();
    expect(measure([game(2, { carried: 0, fitting: 0 })]).items).toBeNull();
    // Une seule partie ne dit rien de la variété.
    expect(measure([game(2)]).variety).toBeNull();
  });

  it('compte la fin de partie avec le niveau et les unités chères, le reroll avec les 3 étoiles', () => {
    const m = measure([game(1, { level: 9, highCost: 2, threeStars: 3 }), game(5, { level: 7, highCost: 0, threeStars: 1 })]);
    expect(m.late!.value).toBe(8.5);
    expect(m.reroll!.value).toBe(2);
  });

  it('mesure les objets partie par partie : une partie à beaucoup d’objets ne pèse pas plus', () => {
    const m = measure([game(1, { carried: 9, fitting: 9 }), game(5, { carried: 3, fitting: 0 })]);
    expect(m.items).toEqual({ value: 0.5, n: 2 });
  });

  it('la polyvalence est la chance que deux parties soient deux compos ; une compo inconnue est toujours différente', () => {
    const comps = (list: (string | null)[]) => measure(list.map((comp) => game(4, { comp }))).variety!.value;
    expect(comps(['a', 'a', 'a'])).toBe(0);
    expect(comps(['a', 'b', 'c'])).toBe(1);
    expect(comps([null, null])).toBe(1);
    expect(comps(['a', 'a', 'b'])).toBeCloseTo(2 / 3);
  });
});

/** Joueurs inventés : le n° i fait top 4 avec la probabilité i / 100 (suite régulière, pas de hasard). */
const crowd = (count: number, games: number) =>
  Array.from({ length: count }, (_, i) =>
    Array.from({ length: games }, (_, g) => game(((g * 37 + i * 11) % 100) / 100 < (i + 0.5) / count ? 1 + (g % 4) : 5 + (g % 4), { comp: `c${(g * (i + 1)) % 5}` })),
  );

describe('empreinte de jeu : comparaison', () => {
  const reference = buildReference(crowd(120, 30), { minGames: 10, maxGames: 50 });

  it('garde les joueurs qui ont assez de parties et rien qui les identifie', () => {
    const mixed = buildReference([...crowd(60, 30), ...crowd(40, 5)], { minGames: 10, maxGames: 50 });
    expect(mixed.players).toBe(60);
    expect(Object.keys(mixed).sort()).toEqual(['axes', 'maxGames', 'minGames', 'players']);
    for (const axis of AXES) expect(mixed.axes[axis].steps).toHaveLength(101);
  });

  it('place un joueur parmi les autres : 0 tout en bas, 1 tout en haut', () => {
    const axis = reference.axes.steady;
    expect(placeIn(axis, { value: 0, n: 50 })).toBeLessThan(0.05);
    expect(placeIn(axis, { value: 1, n: 50 })).toBeGreaterThan(0.95);
    const middle = placeIn(axis, { value: 0.5, n: 30 });
    expect(middle).toBeGreaterThan(0.4);
    expect(middle).toBeLessThan(0.6);
  });

  it('ramène vers le milieu ce qui n’est vu que sur peu de parties', () => {
    const axis = reference.axes.steady;
    expect(placeIn(axis, { value: 0.9, n: 3 })).toBeLessThan(placeIn(axis, { value: 0.9, n: 50 }));
    expect(placeIn(axis, { value: 0.1, n: 3 })).toBeGreaterThan(placeIn(axis, { value: 0.1, n: 50 }));
  });
});

describe('empreinte de jeu : lecture d’un plateau', () => {
  const unit = (id: string, cost: number, star: number, items: string[] = []) => ({ id, cost, star, items, completed: items.length, offensive: 0 });
  const board = {
    placement: 2,
    level: 9,
    lastRound: 33,
    units: [unit('Jax', 2, 3, ['Titan', 'ShojinRadiant', 'Epee']), unit('Vi', 5, 1), unit('Kayle', 7, 1), unit('Jax', 2, 2, ['Titan'])],
    traits: [],
    emblems: [],
  } as unknown as Board;
  const comp = {
    id: 'jax-bodyguard',
    carriers: [
      { id: 'Jax', builds: [{ items: ['Titan', 'Shojin', 'Soif'] }, { items: ['Titan', 'Epine', 'Soif'] }] },
      { id: 'Nasus', builds: [{ items: ['Warmog'] }] },
    ],
  } as unknown as Comp;

  it('compte 3 étoiles, unités chères et objets de la compo sur ses porteurs (radieux compris)', () => {
    expect(playedGame(board, comp)).toEqual({
      place: 2,
      level: 9,
      comp: 'jax-bodyguard',
      threeStars: 1,
      highCost: 2,
      carried: 4,
      fitting: 3,
    });
  });

  it('sans compo reconnue, aucun objet n’est jugé', () => {
    expect(playedGame(board, null)).toMatchObject({ comp: null, carried: 0, fitting: 0 });
  });
});
