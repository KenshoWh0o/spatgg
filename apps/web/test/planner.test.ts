import { describe, expect, it } from 'vitest';
import game from '@spatgg/game-data/data.json';
import type { GameData } from '@spatgg/game-data';
import {
  computeTraits,
  emptyBoard,
  exportTeam,
  firstFreeCell,
  importTeam,
  teamSize,
  type Board,
  type PlannerChampion,
  type PlannerTrait,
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
}));
const traits: PlannerTrait[] = data.traits.map((t) => ({
  id: t.id,
  name: t.name.fr,
  icon: t.icon,
  tiers: t.tiers,
  tierTotal: t.tierTotal,
  countsStars: t.countsStars,
  variable: t.variable,
  unique: t.unique,
}));
const championMap = new Map(champions.map((c) => [c.id, c]));
const traitMap = new Map(traits.map((t) => [t.id, t]));
const notFront = () => false;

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

  it('pose la première ligne devant et les autres derrière', () => {
    const board = emptyBoard();
    expect(firstFreeCell(board, true)).toBe(0);
    expect(firstFreeCell(board, false)).toBe(21);
  });

  it('exporte un code que le même planificateur relit à l’identique', () => {
    const ids = champions.filter((c) => c.code != null).slice(0, 8).map((c) => c.id);
    const { code, missing, overflow } = exportTeam(boardOf(ids), championMap, data.meta.setCoreName);
    expect(code).toMatch(/^02[0-9a-f]{30}TFTSet19$/);
    expect(missing).toEqual([]);
    expect(overflow).toEqual([]);
    const back = importTeam(code!, champions, data.meta.setCoreName, notFront);
    expect(back.filter(Boolean).map((u) => u!.id).sort()).toEqual([...ids].sort());
  });

  it('signale au-delà de 10 champions et les champions sans code', () => {
    const withCode = champions.filter((c) => c.code != null).slice(0, 11).map((c) => c.id);
    const noCode = champions.filter((c) => c.code == null).map((c) => c.id);
    const r = exportTeam(boardOf([...withCode, ...noCode]), championMap, data.meta.setCoreName);
    expect(r.overflow).toHaveLength(1);
    expect(r.missing).toHaveLength(noCode.length);
  });

  it('refuse un code d’un autre set', () => {
    expect(() => importTeam('02001000000000000000000000000000TFTSet18', champions, 'TFTSet19', notFront)).toThrow();
  });
});
