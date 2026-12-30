'use client';

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import hex from '@/components/comp/HexBoard.module.css';
import { Stars } from '@/components/stage/Stars';
import { BOARD_COLS, BOARD_ROWS, type Board, type PlannerIndex, type Stars as StarCount } from '@/lib/planner';
import styles from './PlanBoard.module.css';

const at = (cell: number) => {
  const row = Math.floor(cell / BOARD_COLS);
  return { '--row': row, '--col': (cell % BOARD_COLS) + (row % 2) / 2 } as CSSProperties;
};

/**
 * Le plateau qu'on remplit : 28 cases qui sont des boutons, un seul arrêt au clavier. La rangée du haut fait face à
 * l'adversaire, comme sur les fiches de compo.
 */
export function PlanBoard({
  board,
  index,
  selected,
  dragging,
  over,
  held,
  cells,
  onPick,
  onGrab,
  onRemove,
  onStars,
}: {
  board: Board;
  index: PlannerIndex;
  selected: number | null;
  /** On tient un champion : la case qu'il survole, et celle d'où il part. */
  dragging: boolean;
  over: number | null;
  held: number | null;
  /** Les 28 boutons, pour rendre le focus au plateau. */
  cells: RefObject<(HTMLButtonElement | null)[]>;
  onPick: (cell: number) => void;
  onGrab: (cell: number, event: PointerEvent) => void;
  onRemove: (cell: number) => void;
  onStars: (cell: number, stars: StarCount) => void;
}) {
  const t = useTranslations('planner');
  const [stop, setStop] = useState(3);

  const onKeyDown = (event: KeyboardEvent) => {
    const row = Math.floor(stop / BOARD_COLS);
    const col = stop % BOARD_COLS;
    const to: Record<string, number | undefined> = {
      ArrowLeft: col > 0 ? stop - 1 : undefined,
      ArrowRight: col < BOARD_COLS - 1 ? stop + 1 : undefined,
      ArrowUp: row > 0 ? stop - BOARD_COLS : undefined,
      ArrowDown: row < BOARD_ROWS - 1 ? stop + BOARD_COLS : undefined,
      Home: row * BOARD_COLS,
      End: row * BOARD_COLS + BOARD_COLS - 1,
    };
    if (event.key in to) {
      event.preventDefault();
      const next = to[event.key];
      if (next === undefined) return;
      setStop(next);
      cells.current[next]?.focus();
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && board[stop]) {
      event.preventDefault();
      onRemove(stop);
    } else if (['1', '2', '3'].includes(event.key) && board[stop]) {
      onStars(stop, Number(event.key) as StarCount);
    }
  };

  return (
    <div className={`${hex.frame} ${styles.frame}`}>
      <div
        className={`${hex.board} ${styles.board}`}
        role="group"
        aria-label={t('boardLabel')}
        aria-describedby="plateau-aide"
        data-dragging={dragging || undefined}
        onKeyDown={onKeyDown}
      >
        {board.map((unit, cell) => {
          const champion = unit && index.units.get(unit.id);
          const place = { row: Math.floor(cell / BOARD_COLS) + 1, col: (cell % BOARD_COLS) + 1 };
          return (
            <button
              key={cell}
              ref={(el) => {
                cells.current[cell] = el;
              }}
              type="button"
              data-cell={cell}
              data-over={over === cell || undefined}
              data-held={held === cell || undefined}
              className={`${hex.seat} ${styles.cell}`}
              style={at(cell)}
              data-cost={champion ? (champion.cost > 5 ? 7 : champion.cost) : undefined}
              aria-pressed={unit ? selected === cell : undefined}
              aria-label={
                unit && champion
                  ? t('unitCell', {
                      name: champion.name,
                      stars: unit.stars,
                      items: (unit.items ?? []).length,
                      list: (unit.items ?? []).map((id) => index.items.get(id)?.name).join(', '),
                      ...place,
                    })
                  : t('emptyCell', place)
              }
              tabIndex={stop === cell ? 0 : -1}
              onFocus={() => setStop(cell)}
              onClick={() => onPick(cell)}
              onPointerDown={unit ? (event) => onGrab(cell, event) : undefined}
            >
              {unit && champion ? (
                <>
                  <span className={`${hex.hex} ${styles.hit}`}>
                    <img src={champion.icon} alt="" width={128} height={128} draggable={false} decoding="async" />
                  </span>
                  <Stars count={unit.stars} className={hex.stars} />
                  {unit.items?.length ? (
                    <span className={hex.items}>
                      {unit.items.map((id, i) => (
                        <img key={`${id}-${i}`} src={index.items.get(id)?.icon} alt="" width={64} height={64} draggable={false} decoding="async" />
                      ))}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className={`${styles.hit} ${styles.empty}`} />
              )}
            </button>
          );
        })}
      </div>
      <p id="plateau-aide" className="sr-only">
        {t('boardHelp')}
      </p>
    </div>
  );
}
