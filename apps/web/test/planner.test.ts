import { describe, expect, it } from 'vitest';
import game from '@spatgg/game-data/data.json';
import type { GameData } from '@spatgg/game-data';
import {
  boardCost,
  canHold,
  cellFor,
  closestComp,
  computeTraits,
  emptyBoard,
  exportTeam,
  importTeam,
  levelFor,
  missingFrom,
  nextUnits,
  readBoard,
  teamSize,
  writeBoard,
  type Board,
  type PlannerChampion,
  type PlannerTrait,
  type RefComp,
} from '@/lib/planner';

const data = game as unknown as GameData;
const champions: PlannerChampion[] = data.champions.map((c) => ({
  id: c.id,
  name: c.name.fr,
  cost: c.cost,
  traits: c.traits,
  forms: c.forms,
  icon: c.icon,
  code: c.plannerCode,
  role: c.role,
  range: c.range,
}));
const traits: PlannerTrait[] = data.traits.map((t) => ({
  id: t.id,
  name: t.name.fr,
  icon: t.icon,
  tiers: t.tiers,
  countsStars: t.countsStars,
  variable: t.variable,
  unique: t.unique,
}));
const championMap = new Map(champions.map((c) => [c.id, c]));
const traitMap = new Map(traits.map((t) => [t.id, t]));

function boardOf(ids: string[], stars: 1 | 2 | 3 = 1): Board {
  const board = emptyBoard();
  ids.forEach((id, i) => (board[i] = { id, stars }));
  return board;
}

const kda = champions.filter((c) => c.traits.includes('DA_KDA19')).map((c) => c.id);

describe('planificateur', () => {
  it('compte un champion une seule fois même posé deux fois', () => {
    const id = kda[0];
    const states = computeTraits(boardOf([id, id]), championMap, traitMap);
    const kdaState = states.find((s) => s.trait.id === 'DA_KDA19');
    expect(kdaState?.count).toBe(1);
  });

  it('compte les niveaux d’étoiles pour K/DA', () => {
    const one = computeTraits(boardOf(kda.slice(0, 3), 1), championMap, traitMap);
    const two = computeTraits(boardOf(kda.slice(0, 3), 2), championMap, traitMap);
    expect(one.find((s) => s.trait.id === 'DA_KDA19')?.count).toBe(3);
    expect(two.find((s) => s.trait.id === 'DA_KDA19')?.count).toBe(6);
  });

  it('ne compte pas Collab, qui change à chaque partie', () => {
    const all = computeTraits(boardOf(champions.slice(0, 20).map((c) => c.id)), championMap, traitMap);
    expect(all.some((s) => s.trait.variable)).toBe(false);
  });

  it('met les traits actifs avant les inactifs', () => {
    const states = computeTraits(boardOf(kda.slice(0, 6)), championMap, traitMap);
    const firstInactive = states.findIndex((s) => s.active < 0);
    if (firstInactive >= 0) expect(states.slice(firstInactive).every((s) => s.active < 0)).toBe(true);
  });

  it('compte deux places pour Baron Nashor', () => {
    expect(teamSize(boardOf(['DA_BaronNashor19', kda[0]]))).toBe(3);
  });

  it('compte l’or qu’il faut pour acheter ce plateau : trois exemplaires par étoile', () => {
    const price = (id: string) => championMap.get(id)!.cost;
    const board = boardOf([kda[0], kda[1]]);
    expect(boardCost(board, championMap)).toBe(price(kda[0]) + price(kda[1]));
    board[board.findIndex((u) => u?.id === kda[0])]!.stars = 3;
    expect(boardCost(board, championMap)).toBe(9 * price(kda[0]) + price(kda[1]));
  });

  it('pose un tank au centre de la première rangée, un tireur dans un coin du fond', () => {
    const role = (r: string, range: number) => champions.find((c) => c.role === r && c.range === range)!;
    const board = emptyBoard();
    expect(cellFor(board, role('APTank', 1))).toBe(3);
    expect(cellFor(board, role('ADCarry', 4))).toBe(21);
    board[21] = { id: kda[0], stars: 1 };
    expect(cellFor(board, role('ADCarry', 4))).toBe(22);
    expect(cellFor(board.map(() => ({ id: kda[0], stars: 1 })), role('ADCarry', 4))).toBe(-1);
  });

  it('exporte un code que le même planificateur relit à l’identique', () => {
    const ids = champions.filter((c) => c.code != null).slice(0, 8).map((c) => c.id);
    const { code, missing, overflow } = exportTeam(boardOf(ids), championMap, data.meta.setCoreName);
    expect(code).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
    expect(missing).toEqual([]);
    expect(overflow).toEqual([]);
    const back = importTeam(code!, champions, data.meta.setCoreName);
    expect(back.filter(Boolean).map((u) => u!.id).sort()).toEqual([...ids].sort());
  });

  it('place l’équipe d’un code collé : les tanks devant, les tireurs au fond', () => {
    const team = ['APTank', 'ADCarry', 'ADFighter'].map((role) => champions.find((c) => c.role === role && c.code != null)!);
    const { code } = exportTeam(boardOf(team.map((c) => c.id)), championMap, data.meta.setCoreName);
    const back = importTeam(code!, champions, data.meta.setCoreName);
    const row = (id: string) => Math.floor(back.findIndex((u) => u?.id === id) / 7);
    expect(team.map((c) => row(c.id))).toEqual([0, 3, 1]);
  });

  it('signale au-delà de 10 champions et les champions sans code', () => {
    const withCode = champions.filter((c) => c.code != null).slice(0, 11).map((c) => c.id);
    const noCode = champions.filter((c) => c.code == null).map((c) => c.id);
    const r = exportTeam(boardOf([...withCode, ...noCode]), championMap, data.meta.setCoreName);
    expect(r.overflow).toHaveLength(1);
    expect(r.missing).toHaveLength(noCode.length);
  });

  it('refuse un code d’un autre set', () => {
    expect(() => importTeam('02001000000000000000000000000000TFTSet18', champions, 'TFTSet19')).toThrow();
  });
});

const emblems = new Map(data.items.flatMap((i) => (i.kind === 'emblem' && i.trait ? [[i.id, i.trait] as const] : [])));
const having = (id: string) => champions.filter((c) => c.traits.includes(id)).map((c) => c.id);
const countOf = (board: Board, trait: string) => computeTraits(board, championMap, traitMap, emblems).find((s) => s.trait.id === trait)?.count ?? 0;

describe('objets sur le plateau', () => {
  const [bodyguard] = having('DA_Bodyguard19');
  const [other, second] = champions.filter((c) => !c.traits.includes('DA_Bodyguard19') && !c.traits.includes('DA_KDA19')).map((c) => c.id);
  const wearing = (id: string, items: string[], stars: 1 | 2 | 3 = 1) => {
    const board = emptyBoard();
    board[0] = { id, stars, items };
    return board;
  };

  it('un emblème donne son trait à son porteur, une seule fois', () => {
    expect(countOf(wearing(other, ['DA_Bodyguard19_Emblem']), 'DA_Bodyguard19')).toBe(1);
    expect(countOf(wearing(other, ['DA_Bodyguard19_Emblem', 'DA_Bodyguard19_Emblem']), 'DA_Bodyguard19')).toBe(1);
    expect(countOf(wearing(bodyguard, ['DA_Bodyguard19_Emblem']), 'DA_Bodyguard19')).toBe(1);
  });

  it('un emblème de K/DA compte les étoiles de son porteur, comme le trait', () => {
    expect(countOf(wearing(other, ['DA_KDA19_Emblem'], 2), 'DA_KDA19')).toBe(2);
  });

  it('un même champion posé deux fois garde les emblèmes de ses deux copies', () => {
    const board = emptyBoard();
    board[0] = { id: other, stars: 2, items: [] };
    board[1] = { id: other, stars: 1, items: ['DA_Bodyguard19_Emblem'] };
    expect(countOf(board, 'DA_Bodyguard19')).toBe(1);
  });

  it('la Couronne, la Cape et le Bouclier du Tacticien donnent chacun une place', () => {
    const extra = new Set(['DA_TacticiansCrown', 'DA_TacticiansCape', 'DA_TacticiansShield']);
    const board = wearing(other, ['DA_TacticiansCrown']);
    board[1] = { id: second, stars: 1 };
    expect(levelFor(board, extra)).toBe(1);
    expect(levelFor(emptyBoard(), extra)).toBe(0);
  });

  it('un champion ne prend pas l’emblème d’un trait qu’il a déjà, ni plus de trois objets', () => {
    const rules = { champions: championMap, emblems };
    expect(canHold({ id: bodyguard, stars: 1 }, 'DA_Bodyguard19_Emblem', rules)).toBe(false);
    expect(canHold({ id: other, stars: 1 }, 'DA_Bodyguard19_Emblem', rules)).toBe(true);
    expect(canHold({ id: other, stars: 1, items: ['DA_Bodyguard19_Emblem'] }, 'DA_Bodyguard19_Emblem', rules)).toBe(false);
    expect(canHold({ id: other, stars: 1, items: ['a', 'b', 'c'] }, 'DA_GuinsoosRageblade', rules)).toBe(false);
  });
});

describe('plateau dans l’adresse', () => {
  const known = { units: championMap, items: new Map(data.items.map((i) => [i.id, i])) };
  const round = (board: Board) => readBoard(writeBoard(board), known);

  it('garde les cases, les étoiles, les objets et la forme', () => {
    const board = emptyBoard();
    board[3] = { id: 'DA_Jax19', stars: 3, items: ['DA_Warmogs', 'DA_Component_BFSword'].filter((id) => known.items.has(id)) };
    board[21] = { id: 'DA_Seraphine19_Indie', stars: 2, form: 'DA_Seraphine19_SuperstarTrait' };
    board[27] = { id: 'DA_19_Ahri', stars: 1, items: ['DA_KDA19_Emblem', 'DA_GuinsoosRageblade'] };
    expect(round(board)).toEqual(board);
  });

  it('s’écrit sans caractère que l’adresse transformerait', () => {
    const board = emptyBoard();
    board[0] = { id: 'DA_Jax19', stars: 2, items: ['DA_GuinsoosRageblade', 'TFT_Emblem_CHANGEME'] };
    const text = writeBoard(board);
    expect(text).toMatch(/^[\w.,~-]+$/);
    expect(new URLSearchParams(`b=${text}`).get('b')).toBe(text);
    expect(writeBoard(emptyBoard())).toBe('');
  });

  it('laisse de côté ce qu’il ne connaît pas, sans rien casser', () => {
    expect(readBoard('', known)).toEqual(emptyBoard());
    expect(readBoard('Personne.3.2,Jax19.99.2,Jax19,Jax19.4.7,Vi19.4.1', known).filter(Boolean)).toEqual([{ id: 'DA_Jax19', stars: 1 }]);
    const [unit] = readBoard('Jax19.0.2.Rien.GuinsoosRageblade.GuinsoosRageblade.GuinsoosRageblade.GuinsoosRageblade', known);
    expect(unit).toEqual({ id: 'DA_Jax19', stars: 2, items: Array(3).fill('DA_GuinsoosRageblade') });
  });
});

describe('un champion de plus', () => {
  it('propose ceux qui font passer un trait au palier suivant, avec ce palier', () => {
    const bodyguards = having('DA_Bodyguard19');
    const tiers = traitMap.get('DA_Bodyguard19')!.tiers.map((t) => t.minUnits);
    const board = boardOf(bodyguards.slice(0, tiers[0] - 1));
    const list = nextUnits(board, champions, championMap, traitMap, emblems);
    const next = list.filter((x) => x.gains.some((g) => g.trait === 'DA_Bodyguard19'));
    expect(next.map((x) => x.id).sort()).toEqual(bodyguards.slice(tiers[0] - 1).sort());
    expect(next[0].gains.find((g) => g.trait === 'DA_Bodyguard19')).toMatchObject({ minUnits: tiers[0] });
    expect(list.every((x) => x.gains.length > 0)).toBe(true);
  });

  it('met devant celui qui complète le plus de traits, et oublie ceux déjà posés et les traits d’un seul champion', () => {
    const board = boardOf(having('DA_Bodyguard19').slice(0, 3));
    const list = nextUnits(board, champions, championMap, traitMap, emblems);
    const counts = list.map((x) => x.gains.length);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(list.some((x) => board.some((u) => u?.id === x.id))).toBe(false);
    expect(list.flatMap((x) => x.gains).some((g) => traitMap.get(g.trait)!.unique)).toBe(false);
  });
});

describe('compo la plus proche', () => {
  const refs = [
    { id: 'jax', units: [['DA_Jax19', 1, 3], ['DA_Nasus19', 0.95, 2], ['DA_Vi19', 0.5, 0], ['DA_Bard19', 0.1, 0]] },
    { id: 'jinx', units: [['DA_Jinx19', 1, 3], ['DA_Bard19', 0.9, 0], ['DA_Vi19', 0.8, 2], ['DA_Nasus19', 0.6, 0]] },
  ] satisfies RefComp[];

  it('compare les champions, et les objets quand il y en a', () => {
    expect(closestComp(boardOf(['DA_Jax19', 'DA_Nasus19']), refs)?.id).toBe('jax');
    expect(closestComp(boardOf(['DA_Jinx19', 'DA_Bard19']), refs)?.id).toBe('jinx');
    // Mêmes champions : les trois objets sur Vi désignent la seconde.
    const board = boardOf(['DA_Nasus19', 'DA_Vi19', 'DA_Bard19']);
    board[1] = { ...board[1]!, items: ['a', 'b', 'c'] };
    expect(closestComp(board, refs)?.id).toBe('jinx');
  });

  it('ne nomme rien quand rien ne ressemble', () => {
    expect(closestComp(emptyBoard(), refs)).toBeNull();
    expect(closestComp(boardOf(['DA_19_Ahri', 'DA_Mel19', 'DA_Garen19', 'DA_Bard19']), refs)).toBeNull();
  });

  it('dit ce que la compo joue et qui manque ici, du plus joué au moins joué', () => {
    expect(missingFrom(boardOf(['DA_Jinx19']), refs[1], 0.5).map((m) => m.id)).toEqual(['DA_Bard19', 'DA_Vi19', 'DA_Nasus19']);
    expect(missingFrom(boardOf(['DA_Jax19']), refs[0], 0.4).map((m) => m.id)).toEqual(['DA_Nasus19', 'DA_Vi19']);
  });
});
