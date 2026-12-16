'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import styles from './ItemRecipes.module.css';

export type RecipeComponent = { id: string; name: string; icon: string };
export type RecipeItem = {
  id: string;
  name: string;
  icon: string;
  recipe: [string, string];
  /** Version « de la lumière » de l'objet, si elle existe (rattachée par son identifiant ; id : son infobulle). */
  radiant: { id: string; name: string; icon: string } | null;
  /** Effet de l'objet (texte du jeu), si connu. */
  description: string | null;
  /** Pour un emblème : le nom du type qu'il donne. */
  emblemOf: string | null;
};

type Props = { components: RecipeComponent[]; items: RecipeItem[] };

const pairKey = (a: string, b: string) => [a, b].sort().join('+');

/** Sans composant choisi, la liste montre d'abord dix objets (moins d'images à charger, page moins longue). */
const PREVIEW = 10;

/**
 * Recettes des objets complets : on choisit un ou deux composants, la liste montre ce qu'ils fabriquent.
 * Sur grand écran, le tableau composant × composant (cliquable) complète la liste.
 */
export function ItemRecipes({ components, items }: Props) {
  const t = useTranslations('items');
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const componentMap = useMemo(() => new Map(components.map((c) => [c.id, c])), [components]);
  const byPair = useMemo(() => new Map(items.map((i) => [pairKey(...i.recipe), i])), [items]);

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id].slice(-2),
    );

  const results =
    selected.length === 2
      ? items.filter((i) => pairKey(...i.recipe) === pairKey(selected[0], selected[1]))
      : selected.length === 1
        ? items.filter((i) => i.recipe.includes(selected[0]))
        : items;

  const truncated = selected.length === 0 && !expanded && results.length > PREVIEW;
  const visible = truncated ? results.slice(0, PREVIEW) : results;

  const names = selected.map((id) => componentMap.get(id)?.name ?? id);
  const summary =
    selected.length === 0
      ? t('all', { count: items.length })
      : selected.length === 1
        ? t('withOne', { count: results.length, a: names[0] })
        : results.length
          ? t('withTwo', { a: names[0], b: names[1] })
          : t('noRecipe', { a: names[0], b: names[1] });

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <div className={styles.tray} role="group" aria-label={t('trayLabel')}>
          {components.map((c) => {
            const pressed = selected.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={styles.component}
                aria-pressed={pressed}
                onClick={() => toggle(c.id)}
              >
                <img src={c.icon} alt="" className={styles.componentIcon} />
                <span className={styles.componentName}>{c.name}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.summaryRow}>
          <p className={styles.summary} role="status" aria-live="polite">
            {summary}
          </p>
          {selected.length ? (
            <button type="button" className={styles.reset} onClick={() => setSelected([])}>
              {t('reset')}
            </button>
          ) : null}
        </div>
        <ul className={styles.list}>
          {visible.map((item) => {
            const [a, b] = item.recipe.map((id) => componentMap.get(id));
            return (
              <li key={item.id} className={styles.row}>
                <img src={item.icon} alt="" className={styles.itemIcon} loading="lazy" decoding="async" />
                <span className={styles.rowBody}>
                  <span className={styles.itemName}>
                    {item.name}
                    {item.emblemOf ? <span className={styles.tag}>{t('emblemTag')}</span> : null}
                  </span>
                  <span className={styles.recipe}>
                    {[a, b].map((part, i) =>
                      part ? (
                        <span key={i} className={styles.part}>
                          {i ? (
                            <span className={styles.plus} aria-hidden="true">
                              +
                            </span>
                          ) : null}
                          <img src={part.icon} alt="" className={styles.partIcon} loading="lazy" decoding="async" />
                          <span className={selected.includes(part.id) ? styles.partOn : undefined}>{part.name}</span>
                        </span>
                      ) : null,
                    )}
                  </span>
                  {item.description ? <span className={styles.effect}>{item.description}</span> : null}
                </span>
                {item.radiant ? (
                  <img
                    src={item.radiant.icon}
                    alt={t('radiantOf', { name: item.radiant.name })}
                    data-tip={`item:${item.radiant.id}`}
                    className={styles.radiant}
                    loading="lazy"
                    decoding="async"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
        {truncated ? (
          <button type="button" className={styles.more} onClick={() => setExpanded(true)}>
            {t('showAll', { count: results.length })}
          </button>
        ) : null}
      </div>

      {/* Tableau des recettes : lignes et colonnes = composants, case = objet obtenu. Chaque icône s'explique par
          l'infobulle du site (data-tip), au survol, au focus et à l'appui long : pas de title, qui la doublerait. */}
      <div className={styles.gridWrap}>
        <table className={styles.grid}>
          <caption className="sr-only">{t('gridCaption')}</caption>
          <thead>
            <tr>
              <td />
              {components.map((c) => (
                <th key={c.id} scope="col" className={selected.includes(c.id) ? styles.headOn : undefined}>
                  <img src={c.icon} alt={c.name} data-tip={`item:${c.id}`} className={styles.headIcon} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {components.map((row) => (
              <tr key={row.id}>
                <th scope="row" className={selected.includes(row.id) ? styles.headOn : undefined}>
                  <img src={row.icon} alt={row.name} data-tip={`item:${row.id}`} className={styles.headIcon} />
                </th>
                {components.map((col) => {
                  const item = byPair.get(pairKey(row.id, col.id));
                  const on =
                    selected.length === 2
                      ? pairKey(row.id, col.id) === pairKey(selected[0], selected[1])
                      : selected.length === 1 && (selected[0] === row.id || selected[0] === col.id);
                  return (
                    <td key={col.id} className={on ? styles.cellOn : undefined}>
                      <button
                        type="button"
                        className={styles.cell}
                        data-emblem={item?.emblemOf ? 'true' : undefined}
                        onClick={() => setSelected([row.id, col.id])}
                        aria-label={
                          item
                            ? t('cell', { a: row.name, b: col.name, item: item.name })
                            : t('cellUnknown', { a: row.name, b: col.name })
                        }
                        data-tip={item ? `item:${item.id}` : undefined}
                      >
                        {item ? (
                          <img src={item.icon} alt="" className={styles.cellIcon} loading="lazy" decoding="async" />
                        ) : (
                          <span className={styles.cellEmpty} aria-hidden="true">
                            ?
                          </span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
