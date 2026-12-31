'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  BOARD_COLS,
  boardCost,
  cellFor,
  closestComp,
  computeTraits,
  exportTeam,
  importTeam,
  levelFor,
  plannerIndex,
  readBoard,
  suggest,
  writeBoard,
  type Board,
  type BoardUnit,
  type PlannerData,
  type Stars,
} from '@/lib/planner';
import { useStored } from '@/lib/remember';

/** Actions qu'on peut annuler, au plus. */
const HISTORY = 30;
/** Champions à partir desquels on nomme une compo : avec deux, trop de compos se ressemblent. */
const ENOUGH = 3;

/** Rangée et colonne d'une case, comptées à partir de 1, comme on les dit. */
export const seatOf = (cell: number) => ({ row: Math.floor(cell / BOARD_COLS) + 1, col: (cell % BOARD_COLS) + 1 });

/**
 * Le plateau, ce qu'il vaut, et tout ce qu'on peut lui faire. Il est écrit dans `text`, comme dans l'adresse : chaque
 * geste rend le texte suivant à `onChange`, et l'ancien reste dans l'historique.
 */
export function usePlan({ data, text, onChange }: { data: PlannerData; text: string; onChange: (next: string) => void }) {
  const t = useTranslations('planner');
  const index = useMemo(() => plannerIndex(data), [data]);
  const board = useMemo(() => readBoard(text, index), [text, index]);
  const [selected, select] = useState<number | null>(null);
  const [past, setPast] = useState<string[]>([]);
  const [said, setSaid] = useState({ text: '', turn: 0 });
  const [last, keep] = useStored('plateau');

  const traits = useMemo(() => computeTraits(board, index.units, index.traits, index.emblems), [board, index]);
  const placed = useMemo(() => new Set(board.flatMap((unit) => unit?.id ?? [])), [board]);
  const near = useMemo(() => (placed.size >= ENOUGH ? (closestComp(board, data.comps)?.comp ?? null) : null), [board, placed, data]);
  const next = useMemo(() => (placed.size ? suggest(board, near, data.champions, index) : []), [board, placed, near, data, index]);

  const nameOf = (id: string) => index.units.get(id)!.name;
  const announce = (message: string) => setSaid((now) => ({ text: message, turn: now.turn + 1 }));
  const put = (after: Board, message: string) => {
    const written = writeBoard(after);
    if (written === text) return;
    setPast((before) => [...before.slice(1 - HISTORY), text]);
    if (written) keep(written);
    onChange(written);
    announce(message);
  };
  const withCells = (...changes: [number, BoardUnit | null][]) => {
    const after = [...board];
    for (const [cell, unit] of changes) after[cell] = unit;
    return after;
  };

  /** Pose un champion ; faux si le plateau est plein. */
  const add = (id: string, cell = cellFor(board, index.units.get(id)!)): boolean => {
    if (cell < 0) return false;
    put(withCells([cell, { id, stars: 1 }]), t('said.placed', { name: nameOf(id), ...seatOf(cell) }));
    return true;
  };
  const removeAt = (cell: number) => {
    const unit = board[cell];
    if (!unit) return;
    if (selected === cell) select(null);
    put(withCells([cell, null]), t('said.removed', { name: nameOf(unit.id) }));
  };
  const move = (from: number, to: number) => {
    const unit = board[from];
    if (!unit || from === to) return;
    if (selected === from) select(to);
    else if (selected === to) select(from);
    put(withCells([to, unit], [from, board[to]]), t('said.placed', { name: nameOf(unit.id), ...seatOf(to) }));
  };

  return {
    index,
    text,
    board,
    traits,
    placed,
    /** La compo la plus proche, dès qu'il y a de quoi la reconnaître ; `wanted` : les champions qui manquent pour ça. */
    near,
    wanted: ENOUGH - placed.size,
    next,
    level: levelFor(board, index.extra),
    gold: boardCost(board, index.units),
    team: exportTeam(board, index.units, data.setCore),
    selected: selected !== null && board[selected] ? selected : null,
    select,
    said,
    /** Le dernier plateau rempli sur cet appareil. */
    last,
    canUndo: past.length > 0,

    add,
    removeAt,
    move,
    cellOf: (id: string) => board.findIndex((unit) => unit?.id === id),
    /** Toucher une case : choisir son champion, ou y poser celui qu'on avait choisi. */
    pick: (cell: number) => {
      if (board[cell]) select(selected === cell ? null : cell);
      else if (selected !== null) move(selected, cell);
    },
    change: (cell: number, unit: BoardUnit) => put(withCells([cell, unit]), t('said.changed', { name: nameOf(unit.id) })),
    setStars: (cell: number, stars: Stars) =>
      put(withCells([cell, { ...board[cell]!, stars }]), t('said.stars', { name: nameOf(board[cell]!.id), stars })),
    undo: () => {
      const before = past.at(-1);
      if (before === undefined) return;
      setPast(past.slice(0, -1));
      select(null);
      onChange(before);
      announce(t('said.undone'));
    },
    clear: () => {
      select(null);
      put(readBoard('', index), t('said.cleared'));
    },
    /** Pose un plateau écrit comme dans l'adresse. */
    open: (written: string) => {
      select(null);
      put(readBoard(written, index), t('said.opened'));
    },
    /** Lit un code d'équipe du jeu. Rend ce qui empêche de le lire, ou null quand l'équipe est posée. */
    openCode: (code: string): 'bad' | 'set' | null => {
      try {
        const team = importTeam(code, data.champions, data.setCore);
        select(null);
        put(team, t('said.code'));
        return null;
      } catch (error) {
        return error instanceof Error && error.message === 'set' ? 'set' : 'bad';
      }
    },
  };
}

export type Plan = ReturnType<typeof usePlan>;
