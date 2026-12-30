'use client';

import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { useEarlyInput } from '@/lib/early-input';
import { foldRows, keepRow, type WayFilter } from '@/lib/patch-filter';
import type { PatchRow, Way } from '@/lib/patch-view';
import { usePins } from '@/lib/pins';
import { ChangeValues, Reason, WayTag } from './ChangeList';
import { Effect } from './Effect';
import { PatchImage } from './PatchImage';
import styles from './PatchList.module.css';

const KINDS = ['champion', 'trait', 'item', 'augment'] as const;

function Row({ row }: { row: PatchRow }) {
  const augment = row.kind === 'augment';
  return (
    <li id={row.anchor} className={styles.row} data-kind={row.kind}>
      <div>
        <Link href={row.href} prefetch={false} className={styles.element}>
          {augment ? (
            <span
              className={styles.augment}
              data-tier={row.tier ?? undefined}
              data-empty={row.icon ? undefined : true}
              style={row.icon ? { ['--icon' as string]: `url(${row.icon})` } : undefined}
              aria-hidden="true"
            />
          ) : (
            <PatchImage tile={row} named={false} />
          )}
          <span className={styles.name}>{row.name}</span>{' '}
          <WayTag change={row} />
        </Link>
      </div>
      <div className={styles.story}>
        <ChangeValues change={row} tag={row.way === 'other' ? undefined : row.way} />
        {row.why ? <Reason text={row.why} /> : null}
      </div>
      {augment ? null : <Effect row={row} />}
    </li>
  );
}

/** Des lignes d'une même famille ; celles qui ne changent qu'à 3★ sont à part, à la fin. */
function Rows({ rows }: { rows: PatchRow[] }) {
  const t = useTranslations('patchPage');
  const main = rows.filter((row) => !row.onlyThreeStars);
  const three = rows.filter((row) => row.onlyThreeStars);
  return (
    <>
      {main.length ? (
        <ul className={styles.rows} data-kind={main[0].kind}>
          {main.map((row) => (
            <Row key={row.id} row={row} />
          ))}
        </ul>
      ) : null}
      {three.length ? (
        <>
          <h4>{t('list.three')}</h4>
          <p className={styles.quiet}>{t('wall.threeText')}</p>
          <ul className={styles.rows}>
            {three.map((row) => (
              <Row key={row.id} row={row} />
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

/**
 * Tous les changements d'un patch, rangés par famille puis du plus au moins joué. Le filtre garde ce qu'on cherche :
 * un nom, une compo, un sens, ou ce qui touche les compos épinglées. `extra` : ce qui suit quand rien n'est filtré.
 */
export function PatchList({ rows, counts, extra }: { rows: PatchRow[]; counts: Record<Way, number>; extra?: ReactNode }) {
  const t = useTranslations('patchPage');
  const pins = usePins();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [way, setWay] = useState<WayFilter>('all');
  useEarlyInput(input, query, setQuery);
  const deferred = useDeferredValue(query);
  const kept = rows.filter((row) => keepRow(row, { way, query: deferred, pins }));
  const all = way === 'all' && !deferred.trim();
  const reset = () => {
    setWay('all');
    setQuery('');
  };

  // On arrive par une adresse (#champion-ahri) : si un filtre ou un repli cachait l'endroit, il s'ouvre d'abord.
  useEffect(() => {
    const jump = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const show = () => {
        const place = document.getElementById(id);
        const fold = place?.closest('details');
        if (!fold || fold.open) return place;
        fold.open = true;
        place?.scrollIntoView();
        return place;
      };
      if (show()) return;
      setWay('all');
      setQuery('');
      window.setTimeout(() => show()?.scrollIntoView(), 60);
    };
    jump();
    window.addEventListener('hashchange', jump);
    return () => window.removeEventListener('hashchange', jump);
  }, []);

  const filters: { key: WayFilter; label: string }[] = [
    { key: 'all', label: t('list.all', { count: rows.length }) },
    ...(['up', 'down', 'other'] as const).filter((key) => counts[key]).map((key) => ({ key, label: t(`list.${key}`, { count: counts[key] }) })),
    ...(pins.length ? [{ key: 'mine' as const, label: t('list.mine') }] : []),
  ];

  return (
    <div className={styles.list}>
      <div className={styles.tools}>
        <label className={controls.field}>
          <Icon name="search" small />
          <span className="sr-only">{t('list.filter')}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('list.placeholder')}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
          />
        </label>
        <fieldset className={controls.chips}>
          <legend className="sr-only">{t('list.wayLabel')}</legend>
          {filters.map(({ key, label }) => (
            <label key={key} className={controls.chip}>
              <input type="radio" name="way" value={key} checked={way === key} onChange={() => setWay(key)} />
              {key === 'mine' ? <Icon name="pin" small /> : null}
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <p className="sr-only" role="status">
        {t('list.shown', { count: kept.length })}
      </p>

      {KINDS.map((kind) => {
        const own = kept.filter((row) => row.kind === kind);
        if (!own.length) return null;
        const [shown, folded] = foldRows(own, !all);
        return (
          <section key={kind} id={kind} className={styles.family} aria-labelledby={`${kind}-titre`}>
            <h3 id={`${kind}-titre`}>{t(`sections.${kind}`)}</h3>
            {kind === 'augment' ? <p className={styles.quiet}>{t('list.augmentText')}</p> : null}
            <Rows rows={shown} />
            {folded.length ? (
              <details className={styles.fold}>
                <summary className={controls.button}>
                  <Icon name="down" small />
                  {t(`list.rest.${kind}`, { count: folded.length })}
                </summary>
                <Rows rows={folded} />
              </details>
            ) : null}
          </section>
        );
      })}
      {all ? extra : null}
      {kept.length ? null : (
        <div className={styles.none}>
          <p>{t('list.none')}</p>
          <button type="button" className={controls.button} onClick={() => (reset(), input.current?.focus())}>
            {t('list.clear')}
          </button>
        </div>
      )}
    </div>
  );
}
