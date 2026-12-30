import { describe, expect, it } from 'vitest';
import { freeSeat, layoutBoard, lineOf, type SeatUnit } from '@/lib/board-layout';

const tank = (id: string, items = 0): SeatUnit => ({ id, role: 'APTank', range: 1, items, main: null });
const ranged = (id: string, items = 0): SeatUnit => ({ id, role: 'APCaster', range: 4, items, main: null });
const melee = (id: string, items = 0): SeatUnit => ({ id, role: 'ADFighter', range: 1, items, main: null });

const seat = (units: SeatUnit[], id: string) => layoutBoard(units).find((s) => s.id === id)!;

describe('placement proposé sur le plateau (4 rangées, la première face à l’adversaire)', () => {
  it('met les tanks devant, le tank principal au centre', () => {
    const units = [tank('a'), { ...tank('b', 3), main: 'tank' as const }, ranged('c')];
    expect(seat(units, 'b')).toMatchObject({ row: 0, col: 3 });
    expect(seat(units, 'a').row).toBe(0);
  });

  it('met le carry à distance dans un coin du fond, ses soutiens à côté', () => {
    const units = [tank('t'), { ...ranged('carry', 3), main: 'carry' as const }, ranged('s1'), ranged('s2')];
    expect(seat(units, 'carry')).toMatchObject({ row: 3, col: 0 });
    expect(seat(units, 's1').row).toBe(3);
    expect(seat(units, 's1').col).toBeLessThan(4);
  });

  it('met un combattant au corps à corps juste derrière les tanks', () => {
    expect(seat([tank('t'), melee('m', 3)], 'm').row).toBe(1);
  });

  it('donne une case différente à chacun, même à 11 unités du même genre', () => {
    const units = Array.from({ length: 11 }, (_, i) => tank(`t${i}`));
    const seats = layoutBoard(units);
    expect(seats).toHaveLength(11);
    expect(new Set(seats.map((s) => `${s.row}-${s.col}`)).size).toBe(11);
    expect(seats.every((s) => s.row >= 0 && s.row < 4 && s.col >= 0 && s.col < 7)).toBe(true);
  });

  it('garde deux exemplaires du même champion', () => {
    expect(layoutBoard([tank('x'), tank('x')])).toHaveLength(2);
  });
});

describe('case proposée pour un champion qu’on ajoute', () => {
  const empty = () => false;
  it('dépend de son rôle et de sa portée', () => {
    expect(lineOf(tank('t'))).toBe('front');
    expect(lineOf(melee('m'))).toBe('melee');
    expect(lineOf(ranged('r'))).toBe('back');
    expect(freeSeat('front', empty)).toEqual({ row: 0, col: 3 });
    expect(freeSeat('melee', empty)).toEqual({ row: 1, col: 3 });
    expect(freeSeat('back', empty)).toEqual({ row: 3, col: 0 });
  });

  it('évite les cases prises, change de rangée quand la sienne est pleine, et rend null sur un plateau plein', () => {
    expect(freeSeat('front', (row, col) => row === 0 && col === 3)).toEqual({ row: 0, col: 2 });
    expect(freeSeat('front', (row) => row === 0)).toEqual({ row: 1, col: 3 });
    expect(freeSeat('back', () => true)).toBeNull();
  });
});
