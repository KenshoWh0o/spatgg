'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useMemo, useState, type CSSProperties } from 'react';
import { PlacementTile } from '@/components/charte/PlacementTile';
import { UnitIcon, type UnitIconProps } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { averageTone, type Place } from '@/lib/perf';
import styles from './EmblemPicker.module.css';

export type PickerEmblem = { id: string; name: string; icon: string; trait: string };
export type PickerUnit = Omit<UnitIconProps, 'size'> & { id: string };
export type PickerComp = {
  id: string;
  href: string;
  name: string;
  /** Illustration nette du carry (fond de la première carte de résultat). */
  art: string | null;
  /** Plateau type, du moins cher au plus cher, avec les objets les plus fréquents. */
  units: PickerUnit[];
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
const LEVELS = ['high', 'medium', 'low'] as const;
const reliability = (n: number) => (n >= 50 ? 'high' : n >= 15 ? 'medium' : 'low');

/**
 * Outil Emblèmes (maquette emblemes) : le joueur choisit lui-même 1 à 4 emblèmes (aucune lecture de partie
 * en cours) ; on montre plusieurs compos qui ont réussi avec eux, d'après des parties déjà jouées.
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
  const emblemById = useMemo(() => new Map(emblems.map((e) => [e.id, e])), [emblems]);
  const emblemName = (id: string) => emblemById.get(id)?.name ?? id;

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
    // Ordre lisible : combinaison exacte d'abord, puis le plus d'emblèmes couverts, puis la fiabilité,
    // puis la place moyenne affichée (une petite base ne passe jamais devant une grande).
    const level = (r: Result) => LEVELS.indexOf(reliability(r.basis));
    const rank = (a: Result, b: Result) =>
      Number(b.exact) - Number(a.exact) || b.covered - a.covered || level(a) - level(b) || a.avg - b.avg;
    const all = [...exact, ...estimated].sort(rank).slice(0, 5);
    const known = new Set(comps.flatMap((c) => c.emblems.map((e) => e.id)));
    return { results: all, missing: picked.filter((id) => !known.has(id)) };
  }, [picked, comps, byId, setByKey]);

  const toggle = (id: string) =>
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < MAX ? [...list, id] : list));
  const full = picked.length >= MAX;
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

  /** Plateau de la compo, l'emblème posé sous l'unité qui le porte (avant ses objets, 3 icônes au plus). */
  const boardOf = (r: Result) =>
    r.comp.units.map((u) => {
      const held = r.holders.filter((h) => h.unit === u.id).map((h) => emblemById.get(h.emblem));
      const icons = held.filter((e) => e != null).map((e) => ({ src: e.icon, name: e.name }));
      return { ...u, items: [...icons, ...(u.items ?? [])].slice(0, 3) };
    });

  return (
    <div className={styles.tool}>
      <section aria-labelledby="pick-title">
        <div className={styles.head}>
          <h2 id="pick-title" className={styles.heading}>
            {t('pickTitle')}
          </h2>
          <span className={styles.headingNote} aria-live="polite">
            {t('picked', { count: picked.length })}
          </span>
        </div>
        <ul className={styles.slots} aria-label={t('slotsLabel')}>
          {Array.from({ length: MAX }, (_, index) => picked[index]).map((id, index) => {
            const e = id ? emblemById.get(id) : undefined;
            return e ? (
              <li key={e.id}>
                <button type="button" className={styles.slot} onClick={() => toggle(e.id)} aria-label={t('remove', { name: e.name })}>
                  <img src={e.icon} alt="" className={styles.slotIcon} />
                </button>
              </li>
            ) : (
              <li key={`empty-${index}`} className={styles.slotEmpty} aria-hidden="true">
                +
              </li>
            );
          })}
        </ul>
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
        {picked.length ? (
          <button type="button" className={styles.clear} onClick={() => setPicked([])}>
            {t('clear')}
          </button>
        ) : null}
      </section>

      <section className={styles.results} aria-labelledby="results-title" aria-live="polite">
        <div className={styles.head}>
          <h2 id="results-title" className={styles.heading}>
            {t('resultsTitle')}
          </h2>
          <span className={styles.headingNote}>{t('resultsNote')}</span>
        </div>
        {!picked.length ? <p className={styles.note}>{t('empty')}</p> : null}
        {picked.length && !results.length ? <p className={styles.note}>{t('noData')}</p> : null}
        {missing.length ? <p className={styles.note}>{t('missing', { names: missing.map(emblemName).join(', ') })}</p> : null}
        <ol className={styles.list}>
          {results.map((r, index) => {
            const level = reliability(r.basis);
            return (
              <li key={r.comp.id} className={styles.result} data-first={index === 0 ? '' : undefined}>
                {index === 0 && r.comp.art ? (
                  <img src={r.comp.art} alt="" className={styles.resultArt} loading="lazy" decoding="async" />
                ) : null}
                <div className={styles.resultHead}>
                  <PlacementTile place={(index + 1) as Place} size="md" label={t('rank', { rank: index + 1 })} />
                  <div className={styles.resultTitles}>
                    <span className={styles.resultName}>{r.comp.name}</span>
                    <span className={styles.resultMeta}>
                      {t(r.exact ? 'exact' : 'estimated', { count: format.number(r.n) })}, {t(`reliability.${level}`)}
                    </span>
                  </div>
                  <div className={styles.resultNumbers}>
                    <b className={`${styles.resultAvg} ${TEXT[averageTone(r.avg)]}`}>
                      <span className="sr-only">{t('avg')} </span>
                      {format.number(r.avg, two)}
                    </b>
                    <span>
                      {t('top4')} {format.number(r.top4, { style: 'percent' })}
                    </span>
                  </div>
                </div>
                <div className={styles.board} style={{ '--units': r.comp.units.length } as CSSProperties}>
                  {boardOf(r).map((u) => (
                    <UnitIcon key={u.id} {...u} size="card" />
                  ))}
                </div>
                {r.holders.length ? (
                  <ul className={styles.holders}>
                    {r.holders.map((h) => (
                      <li key={h.emblem}>
                        {emblemById.get(h.emblem) ? (
                          <img src={emblemById.get(h.emblem)!.icon} alt="" className={styles.holderIcon} />
                        ) : null}
                        {t('placeOn', { emblem: emblemById.get(h.emblem)?.trait ?? emblemName(h.emblem), unit: unitNames[h.unit] ?? h.unit })}
                      </li>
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
