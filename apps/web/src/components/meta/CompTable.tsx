import { Fragment } from 'react';
import { useTranslations } from 'next-intl';
import { SORTS, type Sort } from '@/lib/comp-list';
import type { CompRows, CompRowView } from '@/lib/comp-rows';
import type { HaveData, Ranked } from '@/lib/have';
import { CompRow, type RowActions } from './CompRow';
import styles from './CompTable.module.css';

/**
 * Les compos en tableau sur ordinateur, en liste au téléphone (voir CompRow). Les colonnes suivent la largeur du tableau,
 * pas celle de l'écran : le même tableau tient à côté d'autre chose. Sans `onSort`, les en-têtes ne se cliquent pas.
 * `hand` : ce qu'on a en main ; une colonne dit alors ce que chaque compo en fait, à la place de ses objets habituels.
 */
export function CompTable({
  rows,
  units,
  items,
  sort,
  flip = false,
  onSort,
  previous,
  actionsOf,
  hand,
  label,
}: CompRows & {
  sort: Sort | 'hand';
  flip?: boolean;
  onSort?: (sort: Sort | 'hand') => void;
  previous: string | null;
  actionsOf?: (row: CompRowView) => RowActions;
  hand?: Pick<Ranked, 'uses' | 'rest'> & { data: HaveData };
  label: string;
}) {
  const t = useTranslations('metaPage');
  const keys = hand ? (['hand', ...SORTS] as const) : SORTS;
  // Triée par « Avec mes objets », la liste met à la fin les compos qui n'en font rien, et le dit une fois.
  const idle = hand && sort === 'hand' && hand.rest > 0 && hand.rest < rows.length ? rows.length - hand.rest : -1;
  return (
    <div className={styles.box}>
      <div className={styles.table} data-hand={hand ? '' : undefined}>
        <div className={styles.head}>
          <span className={styles.name}>{t('columns.comp')}</span>
          <span>{t('columns.units')}</span>
          {hand ? null : (
            <>
              <span data-tip={`text:${t('hints.items')}`}>{t('columns.items')}</span>
              <span className={styles.places} data-tip={`text:${t('hints.places')}`}>
                {t('columns.places')}
              </span>
            </>
          )}
          {keys.map((key) =>
            onSort ? (
              <button
                key={key}
                type="button"
                className={styles.sort}
                aria-pressed={sort === key}
                data-key={key}
                data-flip={(sort === key && flip) || undefined}
                data-tip={`text:${t(`hints.${key}`)}`}
                onClick={() => onSort(key)}
              >
                <span className="sr-only">{t('sortBy')} </span>
                {t(`sorts.${key}`)}
              </button>
            ) : (
              <span key={key} className={styles.sort} data-tip={`text:${t(`hints.${key}`)}`}>
                {t(`sorts.${key}`)}
              </span>
            ),
          )}
        </div>
        <ul className={styles.rows} aria-label={label}>
          {rows.map((row, at) => (
            <Fragment key={row.id}>
              {at === idle ? <li className={styles.idle}>{t('hand.rest', { count: hand!.rest })}</li> : null}
              <CompRow
                row={row}
                at={at}
                units={units}
                items={items}
                sort={sort}
                previous={previous}
                actions={actionsOf?.(row)}
                hand={hand ? { data: hand.data, use: hand.uses[row.id] } : undefined}
              />
            </Fragment>
          ))}
        </ul>
      </div>
    </div>
  );
}
