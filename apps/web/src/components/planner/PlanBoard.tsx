'use client';

import { useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import hex from '@/components/comp/HexBoard.module.css';
import { Cells, costOf, seatAt } from '@/components/comp/HexBoard';
import { Stars } from '@/components/stage/Stars';
import { BOARD_COLS, BOARD_ROWS, unitTraits, type Board, type BoardUnit, type PlannerIndex, type Stars as StarCount } from '@/lib/planner';
import { seatOf, type Plan } from './use-plan';
import styles from './PlanBoard.module.css';

/** Le trait compte-t-il cette unité ? Par ses traits, sa forme, ou un emblème qu'elle porte. */
const has = (unit: BoardUnit, trait: string, index: PlannerIndex) =>
  unitTraits(unit, index.units.get(unit.id)!).includes(trait) || (unit.items ?? []).some((item) => index.emblems.get(item) === trait);

/**
 * Le plateau qu'on remplit : 28 cases qui sont des boutons, un seul arrêt au clavier. La rangée du haut fait face à
 * l'adversaire, comme sur la fiche d'une compo. `lit` : le trait à éclairer.
 */
export function PlanBoard({
  plan,
  lit,
  held,
  dragging,
  over,
  cells,
  onGrab,
}: {
  plan: Plan;
  lit: string | null;
  /** On tient un champion : la case qu'il survole, et celle d'où il part. */
  dragging: boolean;
  over: number | null;
  held: number | null;
  /** Les 28 boutons, pour rendre le focus au plateau. */
  cells: RefObject<(HTMLButtonElement | null)[]>;
  onGrab: (cell: number, event: PointerEvent) => void;
}) {
  const t = useTranslations('planner');
  const { board, index, selected } = plan;
  const [stop, setStop] = useState(3);
  // Ce qui vient d'arriver se pose ; ce qui était déjà là ne bouge pas.
  const [seen, setSeen] = useState<{ now: Board; before: Board }>({ now: board, before: board });
  if (seen.now !== board) setSeen({ now: board, before: seen.now });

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
      plan.removeAt(stop);
    } else if (['1', '2', '3'].includes(event.key) && board[stop]) {
      plan.setStars(stop, Number(event.key) as StarCount);
    }
  };

  return (
    <div className={hex.frame} data-board="">
      <div
        className={`${hex.board} ${styles.board}`}
        role="group"
        aria-label={t('boardLabel')}
        aria-describedby="plateau-aide"
        data-dragging={dragging || undefined}
        data-lit={lit ? '' : undefined}
        onKeyDown={onKeyDown}
      >
        <Cells />
        {board.map((unit, cell) => {
          const champion = unit && index.units.get(unit.id);
          const items = unit?.items ?? [];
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
              data-on={(lit && unit && has(unit, lit, index)) || undefined}
              data-new={(unit && unit.id !== seen.before[cell]?.id) || undefined}
              className={`${hex.seat} ${styles.cell}`}
              style={seatAt(Math.floor(cell / BOARD_COLS), cell % BOARD_COLS)}
              data-cost={champion ? costOf(champion.cost) : undefined}
              aria-pressed={unit ? selected === cell : undefined}
              aria-label={
                unit && champion
                  ? t('unitCell', { name: champion.name, stars: unit.stars, items: items.length, list: items.map((id) => index.items.get(id)?.name).join(', '), ...seatOf(cell) })
                  : t('emptyCell', seatOf(cell))
              }
              tabIndex={stop === cell ? 0 : -1}
              onFocus={() => setStop(cell)}
              onClick={() => plan.pick(cell)}
              onPointerDown={unit ? (event) => onGrab(cell, event) : undefined}
              onDragStart={(event) => event.preventDefault()}
            >
              {unit && champion ? (
                <>
                  {/* Pendant qu'on déplace un champion, ceux qu'il survole ne s'expliquent pas. */}
                  <span className={hex.unit} data-tip={dragging ? undefined : `unit:${unit.id}`}>
                    <span className={`${hex.hex} ${styles.face}`}>
                      <img src={champion.icon} alt="" width={128} height={128} decoding="async" />
                    </span>
                    <Stars count={unit.stars} className={hex.stars} />
                  </span>
                  {items.length ? (
                    <span className={`${hex.items} ${styles.items}`}>
                      {items.map((id, i) => (
                        <img
                          key={`${id}-${i}`}
                          src={index.items.get(id)?.icon}
                          alt=""
                          width={64}
                          height={64}
                          decoding="async"
                          data-tip={dragging ? undefined : `item:${id}`}
                        />
                      ))}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className={styles.free} />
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
