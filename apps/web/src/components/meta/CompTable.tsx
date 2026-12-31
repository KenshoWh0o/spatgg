import { useTranslations } from 'next-intl';
import { SORTS, type Sort } from '@/lib/comp-list';
import type { CompRows, CompRowView } from '@/lib/comp-rows';
import { CompRow, type RowActions } from './CompRow';
import styles from './CompTable.module.css';

/**
 * Les compos en tableau sur ordinateur, en liste au téléphone (voir CompRow). Les colonnes suivent la largeur du tableau,
 * pas celle de l'écran : le même tableau tient à côté d'autre chose. Sans `onSort`, les en-têtes ne se cliquent pas.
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
  label,
}: CompRows & {
  sort: Sort;
  flip?: boolean;
  onSort?: (sort: Sort) => void;
  previous: string | null;
  actionsOf?: (row: CompRowView) => RowActions;
  label: string;
}) {
  const t = useTranslations('metaPage');
  return (
    <div className={styles.box}>
      <div className={styles.table}>
        <div className={styles.head}>
          <span className={styles.name}>{t('columns.comp')}</span>
          <span>{t('columns.units')}</span>
          <span data-tip={`text:${t('hints.items')}`}>{t('columns.items')}</span>
          <span className={styles.places} data-tip={`text:${t('hints.places')}`}>
            {t('columns.places')}
          </span>
          {SORTS.map((key) =>
            onSort ? (
              <button
                key={key}
                type="button"
                className={styles.sort}
                aria-pressed={sort === key}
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
          {rows.map((row) => (
            <CompRow key={row.id} row={row} units={units} items={items} sort={sort} previous={previous} actions={actionsOf?.(row)} />
          ))}
        </ul>
      </div>
    </div>
  );
}
