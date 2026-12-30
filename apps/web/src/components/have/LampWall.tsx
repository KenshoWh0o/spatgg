'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ItemIcon } from '@/components/stage/ItemIcon';
import controls from '@/components/ui/controls.module.css';
import { numbers } from '@/lib/format';
import { slams, soon, type HaveData } from '@/lib/have';
import styles from './LampWall.module.css';

/** Objets montrés d'abord : au-delà, on ne choisit plus, on lit. */
const FIRST = 6;
/** Les tiers S et A : « les meilleures compos ». */
const BEST = ['S', 'A'];
const VIEWS = ['now', 'soon'] as const;
type View = (typeof VIEWS)[number];

/**
 * Le mur de lampes : une ligne par objet, une colonne par compo, de la meilleure à la moins bonne. Une lampe allumée
 * veut dire que la compo veut l'objet ; d'un coup d'œil, on voit lequel sert partout et lequel enferme.
 * Sans composant, ce sont les premiers objets en général. Avec, on choisit entre ce qui se fabrique maintenant et ce
 * qui se fabriquera avec un composant de plus : la question du carrousel.
 */
export function LampWall({
  components,
  data,
  onMake,
  onAdd,
}: {
  components: string[];
  data: HaveData;
  onMake: (item: string) => void;
  onAdd: (component: string) => void;
}) {
  const t = useTranslations('havePage');
  const n = numbers(useLocale());
  const [all, setAll] = useState(false);
  const [chosen, setChosen] = useState<View | null>(null);
  const [column, setColumn] = useState<number | null>(null);
  const lists = useMemo(() => ({ now: slams(components, data), soon: soon(components, data) }), [components, data]);
  const wanted: View = chosen ?? 'now';
  const view = lists[wanted].length ? wanted : wanted === 'now' ? 'soon' : 'now';
  const mode = components.length ? view : 'first';
  const rows: { item: string; wanted: string[]; missing?: string }[] = lists[view];
  if (!rows.length) return null;

  const shown = all ? rows : rows.slice(0, FIRST);
  const best = data.comps.filter((c) => BEST.includes(c.tier));
  const pointed = column === null ? null : data.comps[column];
  /** La colonne sous le curseur, d'après les lampes de la ligne. */
  const point = (event: React.PointerEvent<HTMLElement>) => {
    const lamp = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-column]') : null;
    setColumn(lamp ? Number(lamp.dataset.column) : null);
  };

  return (
    <section className={styles.wall} aria-labelledby="fabriquer">
      <header>
        <h2 id="fabriquer">{t(mode === 'first' ? 'firstTitle' : 'makeTitle')}</h2>
        {mode === 'first' ? null : (
          <fieldset className={controls.chips}>
            <legend className="sr-only">{t('makeTitle')}</legend>
            {VIEWS.map((key) => (
              <label key={key} className={controls.chip}>
                <input
                  type="radio"
                  name="fabriquer"
                  value={key}
                  checked={view === key}
                  disabled={!lists[key].length}
                  onChange={() => {
                    setChosen(key);
                    setAll(false);
                  }}
                />
                {t(`views.${key}`)}
              </label>
            ))}
          </fieldset>
        )}
        <p>{t(`wall.${mode}`)}</p>
      </header>
      <div className={styles.grid} onPointerMove={point} onPointerLeave={() => setColumn(null)}>
        <p className={styles.scale} aria-hidden="true">
          <span className={styles.marks}>
            {pointed ? (
              <span className={styles.pointed}>
                <b data-tier={pointed.tier}>{pointed.tier}</b> {pointed.lead} {pointed.trait}, {n.place(pointed.avg)}
              </span>
            ) : (
              data.comps.map((c, i) => (
                <i key={c.id} data-tier={c.tier}>
                  {data.comps[i - 1]?.tier === c.tier ? null : <b>{c.tier}</b>}
                </i>
              ))
            )}
          </span>
        </p>
        <ul className={styles.rows}>
          {shown.map(({ item, wanted, missing }) => {
            const { name, icon, recipe } = data.items[item];
            const set = new Set(wanted);
            const top = best.filter((c) => set.has(c.id)).length;
            return (
              <li key={item} className={styles.row}>
                <span className={styles.icon}>
                  <ItemIcon item={{ id: item, name, icon }} size="lg" named={false} />
                </span>
                <span className={styles.name}>
                  {name}
                  {missing ? (
                    <span className={styles.missing}>
                      {t('missing')} <ItemIcon item={{ id: missing, ...data.items[missing] }} size="sm" named={false} tip={false} />{' '}
                      {data.items[missing].short}
                    </span>
                  ) : recipe ? (
                    <span className={styles.recipe}>
                      {recipe.map((id, i) => (
                        <ItemIcon key={i} item={{ id, ...data.items[id] }} size="sm" tip={false} />
                      ))}
                    </span>
                  ) : null}
                </span>
                <span className={styles.lamps} aria-hidden="true">
                  {data.comps.map((c, i) => (
                    <i key={c.id} data-column={i} data-tier={c.tier} data-lit={set.has(c.id) || undefined} data-pointed={column === i || undefined} />
                  ))}
                </span>
                <span className={styles.wanted}>
                  <b>{t('wanted', { count: wanted.length })}</b> <span>{t('wantedTop', { top, total: best.length })}</span>
                </span>
                <button
                  type="button"
                  className={`${controls.button} ${controls.quiet} ${styles.make}`}
                  aria-label={t(`press.${mode}.label`, { item: missing ? data.items[missing].name : name })}
                  onClick={() => (missing ? onAdd(missing) : onMake(item))}
                >
                  {t(`press.${mode}.text`)}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {rows.length > shown.length ? (
        <button type="button" className={controls.button} onClick={() => setAll(true)}>
          {t('moreItems', { count: rows.length - shown.length })}
        </button>
      ) : null}
    </section>
  );
}
