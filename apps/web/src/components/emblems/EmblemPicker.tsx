'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { GradeBadge } from '@/components/charte/GradeBadge';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { averageTone, type Tier } from '@/lib/perf';
import styles from './EmblemPicker.module.css';

export type PickerEmblem = { id: string; name: string; icon: string; trait: string };
export type PickerComp = {
  id: string;
  href: string;
  name: string;
  style: string;
  tier: Tier;
  icon: string;
  cost: number;
  /** Résultats de la compo avec chaque emblème porté (au moins 5 plateaux). */
  emblems: { id: string; n: number; avg: number; top4: number; holder: string | null }[];
};
export type PickerSet = {
  key: string;
  comps: { comp: string; n: number; avg: number; top4: number; holders: Record<string, string> }[];
};

type Result = {
  comp: PickerComp;
  exact: boolean;
  n: number;
  avg: number;
  top4: number;
  covered: number;
  /** Plateaux qui fondent la fiabilité : la combinaison exacte, ou l'emblème le moins vu de l'estimation. */
  basis: number;
  holders: { emblem: string; unit: string }[];
};

const MAX = 4;
const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };
/** Rapproche les petits échantillons de 4,5 pour classer (même idée que le tier des compos). */
const shrunk = (n: number, avg: number, k = 10) => (n * avg + k * 4.5) / (n + k);
const reliability = (n: number) => (n >= 50 ? 'high' : n >= 15 ? 'medium' : 'low');

/**
 * Outil Emblèmes : le joueur choisit lui-même 1 à 4 emblèmes (aucune lecture de partie en cours) ;
 * on montre plusieurs compos qui ont réussi avec eux, d'après des parties déjà jouées.
 */
export function EmblemPicker({
  emblems,
  comps,
  sets,
  unitNames,
}: {
  emblems: PickerEmblem[];
  comps: PickerComp[];
  sets: PickerSet[];
  unitNames: Record<string, string>;
}) {
  const t = useTranslations('emblemsPage');
  const format = useFormatter();
  const [picked, setPicked] = useState<string[]>([]);
  const byId = useMemo(() => new Map(comps.map((c) => [c.id, c])), [comps]);
  const setByKey = useMemo(() => new Map(sets.map((s) => [s.key, s])), [sets]);
  const emblemName = (id: string) => emblems.find((e) => e.id === id)?.name ?? id;

  const { results, missing } = useMemo(() => {
    if (!picked.length) return { results: [] as Result[], missing: [] as string[] };
    const key = [...picked].sort().join('+');
    // 1. Combinaison exacte vue dans au moins 5 parties d'une compo.
    const exact: Result[] = (setByKey.get(key)?.comps ?? [])
      .filter((x) => byId.has(x.comp))
      .map((x) => ({
        comp: byId.get(x.comp)!,
        exact: true,
        n: x.n,
        avg: x.avg,
        top4: x.top4,
        covered: picked.length,
        basis: x.n,
        holders: Object.entries(x.holders).map(([emblem, unit]) => ({ emblem, unit })),
      }));
    // 2. Estimation : chaque emblème seul dans la compo, pondéré par le nombre de parties.
    const seen = new Set(exact.map((r) => r.comp.id));
    const estimated: Result[] = comps
      .filter((c) => !seen.has(c.id))
      .map((c) => {
        const found = c.emblems.filter((e) => picked.includes(e.id));
        const n = found.reduce((s, e) => s + e.n, 0);
        return {
          comp: c,
          exact: false,
          n,
          avg: n ? found.reduce((s, e) => s + e.avg * e.n, 0) / n : 0,
          top4: n ? found.reduce((s, e) => s + e.top4 * e.n, 0) / n : 0,
          covered: found.length,
          basis: found.length ? Math.min(...found.map((e) => e.n)) : 0,
          holders: found.filter((e) => e.holder).map((e) => ({ emblem: e.id, unit: e.holder! })),
        };
      })
      .filter((r) => r.covered > 0);
    const rank = (a: Result, b: Result) =>
      Number(b.exact) - Number(a.exact) || b.covered - a.covered || shrunk(a.n, a.avg) - shrunk(b.n, b.avg);
    const all = [...exact, ...estimated].sort(rank).slice(0, 5);
    const known = new Set(comps.flatMap((c) => c.emblems.map((e) => e.id)));
    return { results: all, missing: picked.filter((id) => !known.has(id)) };
  }, [picked, comps, byId, setByKey]);

  const toggle = (id: string) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < MAX ? [...list, id] : list));
  const full = picked.length >= MAX;
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

  return (
    <div className={styles.tool}>
      <section aria-labelledby="pick-title">
        <div className={styles.head}>
          <h2 id="pick-title" className={styles.heading}>
            {t('pickTitle')}
            <span className={styles.headingNote} aria-live="polite">
              {t('picked', { count: picked.length })}
            </span>
          </h2>
          {picked.length ? (
            <button type="button" className={styles.clear} onClick={() => setPicked([])}>
              {t('clear')}
            </button>
          ) : null}
        </div>
        <ul className={styles.grid}>
          {emblems.map((e) => {
            const on = picked.includes(e.id);
            return (
              <li key={e.id}>
                <button
                  type="button"
                  className={styles.emblem}
                  aria-pressed={on}
                  aria-disabled={!on && full ? true : undefined}
                  onClick={() => (!on && full ? undefined : toggle(e.id))}
                >
                  <img src={e.icon} alt="" className={styles.emblemIcon} loading="lazy" decoding="async" />
                  <span className={styles.emblemName}>{e.trait}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {full ? <p className={styles.note}>{t('full')}</p> : null}
      </section>

      <section className={styles.results} aria-labelledby="results-title" aria-live="polite">
        <h2 id="results-title" className={styles.heading}>
          {t('resultsTitle')}
          <span className={styles.headingNote}>{t('resultsNote')}</span>
        </h2>
        {!picked.length ? <p className={styles.note}>{t('pickFirst')}</p> : null}
        {picked.length && !results.length ? <p className={styles.note}>{t('noData')}</p> : null}
        {missing.length ? (
          <p className={styles.note}>{t('missing', { names: missing.map(emblemName).join(', ') })}</p>
        ) : null}
        <ol className={styles.list}>
          {results.map((r) => {
            const level = reliability(r.basis);
            return (
              <li key={r.comp.id} className={styles.result}>
                <div className={styles.resultHead}>
                  <img src={r.comp.icon} alt="" className={styles.carry} data-cost={r.comp.cost} loading="lazy" decoding="async" />
                  <div className={styles.resultTitles}>
                    <span className={styles.resultName}>{r.comp.name}</span>
                    <span className={styles.resultStyle}>{r.comp.style}</span>
                  </div>
                  <GradeBadge kind="tier" value={r.comp.tier} size="sm" />
                </div>
                <div className={styles.numbers}>
                  <span>
                    <b className={TEXT[averageTone(r.avg)]}>{format.number(r.avg, two)}</b> {t('avg')}
                  </span>
                  <span>
                    <b>{format.number(r.top4, { style: 'percent' })}</b> {t('top4')}
                  </span>
                  <span className={styles.reliability} data-level={level}>
                    {t(`reliability.${level}`)}
                  </span>
                </div>
                <p className={styles.basis}>
                  {r.exact
                    ? t('exact', { count: format.number(r.n) })
                    : t('estimated', { count: format.number(r.n) })}
                </p>
                {r.holders.length ? (
                  <ul className={styles.holders}>
                    {r.holders.map((h) => (
                      <li key={h.emblem}>{t('placeOn', { emblem: emblemName(h.emblem), unit: unitNames[h.unit] ?? h.unit })}</li>
                    ))}
                  </ul>
                ) : null}
                <Link href={r.comp.href} className={styles.link}>
                  {t('compLink')}
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
