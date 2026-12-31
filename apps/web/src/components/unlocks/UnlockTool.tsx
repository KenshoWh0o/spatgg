'use client';

import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePageSearch } from '@/components/search/use-page-search';
import { Avg } from '@/components/stage/Avg';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import { ToolTop } from '@/components/tools/ToolTop';
import { Beyond } from '@/components/ui/Beyond';
import { CostChips, costs, type CostChoice } from '@/components/ui/CostChips';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { findRows, normalizeSearch } from '@/lib/search';
import type { Unlockable, UnlocksData } from '@/lib/unlocks';
import styles from './UnlockTool.module.css';

/** Ordinateur : tout sur une ligne. Téléphone : le nom et sa place, puis la condition, puis les compos. */
function Row({ unit, comps }: { unit: Unlockable; comps: UnlocksData['comps'] }) {
  const t = useTranslations('unlocks');
  const tu = useTranslations('ui');
  const n = numbers(useLocale());
  return (
    <li className={styles.row} data-unlock={unit.id}>
      <Link href={unit.href} className={styles.face} tabIndex={-1} aria-hidden="true">
        <Portrait unit={unit} named={false} tip={false} />
      </Link>
      <div className={styles.name}>
        <h2>
          <Link href={unit.href}>{unit.name}</Link>
        </h2>
        <p>{[tu('cost', { cost: unit.cost }), ...unit.traits.map((trait) => trait.name)].join(', ')}</p>
      </div>
      <p className={styles.how}>
        {unit.parts.map((part, i) =>
          part.href ? (
            <Link key={i} href={part.href} data-tip={part.tip} prefetch={false}>
              {part.text}
            </Link>
          ) : (
            part.text
          ),
        )}
        {unit.level ? (
          <span>
            <i>, </i>
            {t('level', { level: unit.level })}
          </span>
        ) : null}
      </p>
      {unit.avg === null ? (
        <p className={styles.pick}>{t('never')}</p>
      ) : (
        <>
          <p className={styles.place}>
            <span className="sr-only">{t('placeSaid')} </span>
            <Avg value={unit.avg} thin={unit.thin} />
          </p>
          <p className={styles.pick}>
            <span className="sr-only">{t('pickSaid', { share: n.percent(unit.pick) })}</span>
            <span aria-hidden="true">{n.percent(unit.pick)}</span>
          </p>
        </>
      )}
      {unit.comps.length ? (
        <div className={styles.comps}>
          <span aria-hidden="true">{t('head.comps')}</span>
          <ul aria-label={t('compsSaid', { name: unit.name })}>
            {unit.comps.map((id) => {
              const { unit: carry, lead, trait, badge } = comps[id];
              const name = [lead, trait].filter(Boolean).join(' ');
              return (
                <li key={id}>
                  <Link href={`/meta/${id}`} prefetch={false} data-tip={`text:${name}`}>
                    <Portrait unit={carry} size="sm" named={false} tip={false}>
                      {badge ? (
                        <span className={styles.badge}>
                          <TraitMark trait={badge} style={0} named={false} tip={false} />
                        </span>
                      ) : null}
                    </Portrait>
                    <span className="sr-only">{name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

/** Déblocages : les champions qui n'entrent en boutique qu'une fois leur condition remplie. On cherche ce qu'on joue. */
export function UnlockTool({ data, children }: { data: UnlocksData; children: ReactNode }) {
  const t = useTranslations('unlocks');
  const tt = useTranslations('tools.unlocks');
  const [cost, setCost] = useState<CostChoice>('all');
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const query = normalizeSearch(useDeferredValue(search.query));
  const { rows, beyond } = useMemo(() => findRows(data.units, query, (unit) => costs(cost, unit.cost)), [data, cost, query]);
  const count = data.units.length;
  return (
    <section>
      <ToolTop
        current="unlocks"
        note={tt('note', { count })}
        short={tt('short', { count })}
        field={{ search, input, label: t('search'), placeholder: t('placeholder') }}
      >
        <CostChips value={cost} onChange={setCost} />
      </ToolTop>
      <p role="status" className="sr-only">
        {query ? t('found', { count: rows.length }) : null}
      </p>
      {beyond ? <Beyond /> : null}
      {rows.length ? (
        <div className={styles.list}>
          <div className={styles.heads} aria-hidden="true">
            <span>{t('head.champion')}</span>
            <span>{t('head.how')}</span>
            <span data-tip={`text:${t('pickHint')}`}>{t('head.pick')}</span>
            <span data-tip={`text:${t('placeHint')}`}>{t('head.place')}</span>
            <span>{t('head.comps')}</span>
          </div>
          <ul>
            {rows.map((unit) => (
              <Row key={unit.id} unit={unit} comps={data.comps} />
            ))}
          </ul>
        </div>
      ) : (
        <p className={styles.none}>{t('none', { query: search.query })}</p>
      )}
      {children}
    </section>
  );
}
