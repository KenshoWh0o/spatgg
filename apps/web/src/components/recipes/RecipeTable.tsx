'use client';

import { memo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import { pairKey, type RecipeData, type RecipeIndex } from '@/lib/recipes';
import styles from './RecipeTable.module.css';

/** Case visée : ligne et colonne ; -1 : l'en-tête, donc un composant seul. */
export type Spot = { row: number; col: number };
const LINES = 10;

/** Les deux bandes qui se croisent sur la case : longueur de chacune, en cases, en-tête compris. */
const beams = ({ row, col }: Spot): CSSProperties => {
  const alone = row < 0 || col < 0;
  const at = Math.max(row, col);
  return {
    '--row': alone ? at : row,
    '--col': alone ? at : col,
    '--wide': alone ? LINES + 1 : col + 2,
    '--tall': alone ? LINES + 1 : row + 2,
  } as CSSProperties;
};

const Cell = memo(function Cell({
  id,
  icon,
  label,
  short,
  row,
  col,
  lit,
  picked,
  stop,
}: Spot & {
  id: string;
  icon: string;
  label: string;
  short?: string;
  /** undefined : rien n'est éclairé en particulier. */
  lit: boolean | undefined;
  picked: boolean;
  stop: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.cell}
      data-spot={`${row}:${col}`}
      data-id={id}
      data-head={row < 0 || col < 0 || undefined}
      data-lit={lit}
      data-picked={picked || undefined}
      data-tip={`item:${id}`}
      tabIndex={stop ? 0 : -1}
      aria-label={label}
    >
      <img src={icon} alt="" width={96} height={96} decoding="async" draggable={false} />
      {short ? <span className={styles.short}>{short}</span> : null}
    </button>
  );
});

/**
 * La table des recettes : dix composants en ligne, les mêmes en colonne, et l'objet à chaque croisement. Deux bandes vont
 * des deux composants à la case qu'on vise. Un seul arrêt au clavier, puis les flèches.
 */
export function RecipeTable({
  data,
  index,
  picked,
  spot,
  lit,
  onPick,
}: {
  data: RecipeData;
  index: RecipeIndex;
  picked: string | null;
  /** Case de l'objet montré ; null s'il ne se fabrique pas. */
  spot: Spot | null;
  lit: ReadonlySet<string> | null;
  onPick: (id: string, spot: Spot) => void;
}) {
  const t = useTranslations('recipes');
  const table = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState<Spot>(spot ?? { row: 0, col: 0 });
  const { components } = data;

  const spotOf = (target: EventTarget): { button: HTMLButtonElement; spot: Spot } | null => {
    const button = (target as Element).closest<HTMLButtonElement>('button[data-spot]');
    if (!button) return null;
    const [row, col] = button.dataset.spot!.split(':').map(Number);
    return { button, spot: { row, col } };
  };
  /** Les bandes suivent la souris sans redessiner les cent cases. */
  const aim = (to: Spot | null) => {
    if (!table.current) return;
    for (const [name, value] of Object.entries(beams(to ?? { row: 0, col: 0 }))) table.current.style.setProperty(name, String(value));
    table.current.toggleAttribute('data-aim', Boolean(to));
  };
  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const hit = spotOf(event.target);
    if (hit) aim(hit.spot);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { row, col } = stop;
    const to: Record<string, Spot | undefined> = {
      ArrowLeft: { row, col: col - 1 },
      ArrowRight: { row, col: col + 1 },
      ArrowUp: { row: row - 1, col },
      ArrowDown: { row: row + 1, col },
      Home: { row, col: row < 0 ? 0 : -1 },
      End: { row, col: LINES - 1 },
    };
    const next = to[event.key];
    if (!next) return;
    event.preventDefault();
    // Le coin haut gauche est vide : on n'y va pas, et on ne sort pas de la table.
    if (next.row < -1 || next.col < -1 || next.row >= LINES || next.col >= LINES || (next.row < 0 && next.col < 0)) return;
    setStop(next);
    table.current?.querySelector<HTMLButtonElement>(`[data-spot="${next.row}:${next.col}"]`)?.focus();
    aim(next);
  };

  const cell = (row: number, col: number) => {
    const head = row < 0 || col < 0;
    const thing = head ? components[Math.max(row, col)] : index.made.get(pairKey(components[row].id, components[col].id))!;
    return (
      <Cell
        id={thing.id}
        icon={thing.icon}
        label={head ? thing.name : t('cell', { name: thing.name, a: components[row].name, b: components[col].name })}
        short={head ? thing.short : undefined}
        row={row}
        col={col}
        // Les composants restent toujours lisibles : ce sont eux qui disent ce qu'il manque.
        lit={lit?.has(thing.id) ? true : lit && !head ? false : undefined}
        picked={thing.id === picked && (head || !spot || (spot.row === row && spot.col === col) || lit !== null)}
        stop={stop.row === row && stop.col === col}
      />
    );
  };

  return (
    <div
      ref={table}
      role="grid"
      aria-label={t('tableLabel')}
      className={styles.table}
      style={beams(spot ?? { row: 0, col: 0 })}
      data-aim={spot ? '' : undefined}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        const hit = spotOf(event.target);
        if (hit) setStop(hit.spot);
      }}
      onClick={(event) => {
        const hit = spotOf(event.target);
        if (hit) onPick(hit.button.dataset.id!, hit.spot);
      }}
      onPointerOver={onPointerOver}
      onPointerLeave={() => aim(spot)}
    >
      <span className={styles.beam} data-way="row" aria-hidden="true" />
      <span className={styles.beam} data-way="col" aria-hidden="true" />
      <div role="row" className={styles.row}>
        <span role="columnheader" className={styles.corner}>
          <span className="sr-only">{t('corner')}</span>
        </span>
        {components.map((c, col) => (
          <span key={c.id} role="columnheader">
            {cell(-1, col)}
          </span>
        ))}
      </div>
      {components.map((c, row) => (
        <div key={c.id} role="row" className={styles.row}>
          <span role="rowheader">{cell(row, -1)}</span>
          {components.map((other, col) => (
            <span key={other.id} role="gridcell" aria-selected={spot?.row === row && spot.col === col}>
              {cell(row, col)}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
