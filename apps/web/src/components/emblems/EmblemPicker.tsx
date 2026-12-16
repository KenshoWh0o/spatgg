'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useMemo, useState, type CSSProperties } from 'react';
import tile from '@/components/charte/Tile.module.css';
import { UnitIcon, type UnitIconProps } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { averageTone } from '@/lib/perf';
import styles from './EmblemPicker.module.css';
import { reliability } from '@/lib/reliability';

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
  /**
   * Résultats de la compo avec chaque emblème porté (au moins 5 plateaux) ; traitUnits : palier le plus fréquent
   * du trait de l'emblème quand il est porté (0 si le trait reste inactif).
   */
  emblems: { id: string; n: number; avg: number; top4: number; holder: string | null; traitUnits: number }[];
};
export type PickerSet = {
  key: string;
  comps: {
    comp: string;
    n: number;
    avg: number;
    top4: number;
    holders: Record<string, string>;
    traitUnits: Record<string, number>;
  }[];
};

type Result = {
  comp: PickerComp;
  /** exact : la combinaison choisie ; partial : une partie d'entre eux vus ensemble ; estimated : emblèmes seuls. */
  kind: (typeof KINDS)[number];
  n: number;
  avg: number;
  top4: number;
  covered: number;
  /** Plateaux qui fondent la fiabilité : la combinaison vue ensemble, ou l'emblème le moins vu de l'estimation. */
  basis: number;
  holders: { emblem: string; unit: string; traitUnits: number }[];
};

const MAX = 4;
const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };
const LEVELS = ['high', 'medium', 'low'] as const;
const KINDS = ['exact', 'partial', 'estimated'] as const;

/** Sous-ensembles de `size` éléments, dans l'ordre de la liste. */
function subsets<T>(list: T[], size: number): T[][] {
  if (size === 0) return [[]];
  return list.flatMap((x, i) => subsets(list.slice(i + 1), size - 1).map((rest) => [x, ...rest]));
}

/**
 * Outil Emblèmes (maquette emblemes) : le joueur choisit lui-même 1 à 4 emblèmes (aucune lecture de partie
 * en cours) ; on montre plusieurs compos qui ont réussi avec eux, d'après des parties déjà jouées.
 */
export function EmblemPicker({
  emblems,
  comps,
  sets,
  unitNames,
  patch,
}: {
  emblems: PickerEmblem[];
  comps: PickerComp[];
  sets: PickerSet[];
  unitNames: Record<string, string>;
  /** Patch des parties comptées, dit à côté du titre des compos conseillées. */
  patch: string;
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
    // 1. Combinaison exacte, puis 2. la plus grande sous-combinaison (triplet, paire) vue avec la compo :
    // chaque fois des plateaux où ces emblèmes étaient portés ensemble (au moins 5).
    const together: Result[] = [];
    const seen = new Set<string>();
    for (let size = picked.length; size >= 2 || (size === 1 && picked.length === 1); size--) {
      const found: Result[] = [];
      for (const sub of subsets([...picked].sort(), size)) {
        for (const x of setByKey.get(sub.join('+'))?.comps ?? []) {
          if (!byId.has(x.comp) || seen.has(x.comp)) continue;
          const prev = found.find((r) => r.comp.id === x.comp);
          if (prev && prev.n >= x.n) continue;
          if (prev) found.splice(found.indexOf(prev), 1);
          found.push({
            comp: byId.get(x.comp)!,
            kind: size === picked.length ? 'exact' : 'partial',
            n: x.n,
            avg: x.avg,
            top4: x.top4,
            covered: size,
            basis: x.n,
            holders: Object.entries(x.holders).map(([emblem, unit]) => ({ emblem, unit, traitUnits: x.traitUnits[emblem] ?? 0 })),
          });
        }
      }
      for (const r of found) seen.add(r.comp.id);
      together.push(...found);
      if (size === 1) break;
    }
    // 3. Estimation : chaque emblème seul dans la compo, pondéré par le nombre de parties.
    const estimated: Result[] = comps
      .filter((c) => !seen.has(c.id))
      .map((c) => {
        const found = c.emblems.filter((e) => picked.includes(e.id));
        const n = found.reduce((s, e) => s + e.n, 0);
        return {
          comp: c,
          kind: 'estimated' as const,
          n,
          avg: n ? found.reduce((s, e) => s + e.avg * e.n, 0) / n : 0,
          top4: n ? found.reduce((s, e) => s + e.top4 * e.n, 0) / n : 0,
          covered: found.length,
          basis: found.length ? Math.min(...found.map((e) => e.n)) : 0,
          holders: found.filter((e) => e.holder).map((e) => ({ emblem: e.id, unit: e.holder!, traitUnits: e.traitUnits })),
        };
      })
      .filter((r) => r.covered > 0);
    // Ordre lisible : emblèmes vus ensemble d'abord (exacts, puis sous-combinaisons), puis le plus d'emblèmes
    // couverts, puis la fiabilité, puis la place moyenne affichée (une petite base ne passe jamais devant une grande).
    const level = (r: Result) => LEVELS.indexOf(reliability(r.basis));
    const rank = (a: Result, b: Result) =>
      KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.covered - a.covered || level(a) - level(b) || a.avg - b.avg;
    const all = [...together, ...estimated].sort(rank).slice(0, 5);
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
      const icons = held.filter((e) => e != null).map((e) => ({ id: e.id, src: e.icon, name: e.name }));
      return { ...u, items: [...icons, ...(u.items ?? [])].slice(0, 3) };
    });

  return (
    <div className={styles.tool}>
      {/* Sur ordinateur, le choix reste à l'écran pendant qu'on lit les compos (colonne collante). */}
      <section className={styles.picker} aria-labelledby="pick-title">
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
                <button
                  type="button"
                  className={styles.slot}
                  onClick={() => toggle(e.id)}
                  aria-label={t('remove', { name: e.name })}
                  data-tip={`item:${e.id}`}
                >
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
                  data-tip={`item:${e.id}`}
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
          <span className={styles.headingNote}>{t('resultsNote', { patch })}</span>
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
                  {/* Rang neutre : les couleurs de place (or, violet…) disent une place en partie, pas un rang de conseil. */}
                  <span role="img" className={`${tile.tile} ${tile.md} ${styles.rank}`} aria-label={t('rank', { rank: index + 1 })}>
                    {index + 1}
                  </span>
                  <div className={styles.resultTitles}>
                    <span className={styles.resultName}>{r.comp.name}</span>
                    <span className={styles.resultMeta}>
                      {t(r.kind, { count: r.n, covered: r.covered, total: picked.length })}, {t(`reliability.${level}`)}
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
                          <img
                            src={emblemById.get(h.emblem)!.icon}
                            alt=""
                            className={styles.holderIcon}
                            data-tip={`item:${h.emblem}`}
                          />
                        ) : null}
                        {t(h.traitUnits ? 'placeOnTier' : 'placeOn', {
                          emblem: emblemById.get(h.emblem)?.trait ?? emblemName(h.emblem),
                          unit: unitNames[h.unit] ?? h.unit,
                          units: h.traitUnits,
                        })}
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
