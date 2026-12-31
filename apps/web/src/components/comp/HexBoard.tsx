import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Stars } from '@/components/stage/Stars';
import { Link } from '@/i18n/navigation';
import { BOARD_COLS, BOARD_ROWS } from '@/lib/board-layout';
import type { SeatView } from '@/lib/comp-sheet';
import styles from './HexBoard.module.css';

const CELLS = Array.from({ length: BOARD_ROWS * BOARD_COLS }, (_, i) => ({ row: Math.floor(i / BOARD_COLS), col: i % BOARD_COLS }));
/** Où se pose une case : une rangée sur deux est décalée d'une demi-case. */
export const seatAt = (row: number, col: number) => ({ '--row': row, '--col': col + (row % 2) / 2 }) as CSSProperties;

/** Les 28 cases vides, sous les unités. */
export const Cells = () => (
  <span aria-hidden="true">
    {CELLS.map(({ row, col }) => (
      <span key={`${row}-${col}`} className={styles.cell} style={seatAt(row, col)} />
    ))}
  </span>
);
/** La couleur de coût d'une unité : au-delà de 5 PO, le jeu n'en a qu'une. */
export const costOf = (cost: number) => (cost > 5 ? 7 : cost);

/** Une unité garde son nom d'un plateau à l'autre, même en double : c'est la même case qui glisse. */
const named = (units: SeatView[]) => units.map((seat, i) => ({ ...seat, key: `${seat.unit.id}-${units.slice(0, i).filter((x) => x.unit.id === seat.unit.id).length}` }));

/**
 * Plateau de 4 rangées de 7 cases, comme en jeu : la rangée du haut fait face à l'adversaire. Les étoiles en haut de la
 * case, les objets en bas : une unité garde ses étoiles visibles même derrière un porteur. `lit` : le trait à éclairer.
 * `before` : le plateau montré juste avant, à qui comparer celui-ci. Au doigt, toucher une unité l'explique ; sa page est
 * dans l'infobulle.
 */
export function HexBoard({ units, before, label, lit = null }: { units: SeatView[]; before?: SeatView[]; label: string; lit?: string | null }) {
  const t = useTranslations('ui');
  const had = before && new Set(named(before).map((seat) => seat.key));
  return (
    <div className={styles.frame} data-board="" data-tip-keep="">
      <div className={styles.board}>
        <Cells />
        <ul aria-label={label} data-lit={lit ? '' : undefined}>
          {named(units).map(({ key, unit, stars, items, row, col, traits, href }) => (
            <li
              key={key}
              className={styles.seat}
              style={seatAt(row, col)}
              data-seat={unit.id}
              data-cost={costOf(unit.cost)}
              data-on={(lit && traits.includes(lit)) || undefined}
              data-new={(had && !had.has(key)) || undefined}
            >
              <Link href={href} className={styles.unit} data-tip={`unit:${unit.id}`} data-tip-tap="">
                <span className={styles.hex}>
                  <img src={unit.icon} alt={unit.name} width={128} height={128} loading="lazy" decoding="async" />
                </span>
                <Stars count={stars} className={styles.stars} />
                <span className="sr-only">, {t('stars', { count: stars })}</span>
              </Link>
              {items.length ? (
                <span className={styles.items}>
                  {items.map((item, k) => (
                    <img
                      key={`${item.id}-${k}`}
                      src={item.icon}
                      alt={item.name}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      data-tip={`item:${item.id}`}
                    />
                  ))}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
