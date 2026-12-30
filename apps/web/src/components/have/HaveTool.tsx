'use client';

import { startTransition, useMemo, useOptimistic, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import { add, countAll, EMPTY, fitComps, make, readHave, writeHave, type Have, type HaveData, type Order } from '@/lib/have';
import { useRemembered } from '@/lib/remember';
import { FitRow } from './FitRow';
import { LampWall } from './LampWall';
import { Sampler } from './Sampler';
import styles from './HaveTool.module.css';

const ORDERS = ['result', 'usage'] as const satisfies readonly Order[];
/** Compos montrées d'abord : de quoi choisir, sans liste interminable. */
const FIRST = 8;

/**
 * L'adresse est la seule mémoire de l'outil : on peut la partager, la garder, y revenir. L'appui se voit tout de
 * suite, sans attendre que l'adresse change.
 */
export function HaveToolFromUrl({ data, children }: { data: HaveData; children: ReactNode }) {
  const params = useSearchParams();
  const saved = useMemo(() => readHave(params, data), [params, data]);
  const [have, show] = useOptimistic(saved);
  const change = (next: Have) =>
    startTransition(() => {
      show(next);
      const text = writeHave(next);
      window.history.replaceState(null, '', text ? `?${text}` : window.location.pathname);
    });
  return (
    <HaveTool data={data} have={have} onChange={change}>
      {children}
    </HaveTool>
  );
}

/** Ce qu'on a à gauche, ce que ça vaut à droite. `children` : comment les compos sont classées. */
export function HaveTool({
  data,
  have = EMPTY,
  onChange = () => {},
  children,
}: {
  data: HaveData;
  have?: Have;
  onChange?: (next: Have) => void;
  children: ReactNode;
}) {
  const t = useTranslations('havePage');
  const [order, setOrder] = useRemembered('jai-quoi-ordre', ORDERS, 'result');
  const [all, setAll] = useState(false);
  const total = countAll(have);
  const { fits, others } = useMemo(() => fitComps(have, data, order), [have, data, order]);
  const list = fits.length ? fits : others;
  const shown = all ? list : list.slice(0, FIRST);

  return (
    <div className={styles.tool}>
      <Sampler data={data} have={have} onChange={onChange} />

      <div className={styles.results} id="resultats">
        {have.components.length || !total ? (
          <LampWall
            components={have.components}
            data={data}
            onMake={(id) => onChange(make(have, id, data))}
            onAdd={(id) => onChange(add(have, id, data))}
          />
        ) : null}

        {total ? (
          <section className={styles.comps} aria-labelledby="compos">
            <header>
              <h2 id="compos">{t('compsTitle')}</h2>
              <fieldset className={controls.chips}>
                <legend className="sr-only">{t('orderLabel')}</legend>
                {ORDERS.map((key) => (
                  <label key={key} className={controls.chip}>
                    <input type="radio" name="ordre" value={key} checked={order === key} onChange={() => setOrder(key)} />
                    {t(`orders.${key}`)}
                  </label>
                ))}
              </fieldset>
            </header>
            {fits.length ? null : <p className={styles.note}>{t('nobody')}</p>}
            <ol className={styles.fits}>
              {shown.map((one) => (
                <FitRow key={one.comp.id} fit={one} data={data} />
              ))}
            </ol>
            {list.length > shown.length ? (
              <button type="button" className={controls.button} onClick={() => setAll(true)}>
                {t('more', { count: list.length - shown.length })}
              </button>
            ) : null}
            {fits.length && others.length ? <p className={styles.note}>{t('others', { count: others.length })}</p> : null}
          </section>
        ) : null}
        {children}
      </div>
    </div>
  );
}
