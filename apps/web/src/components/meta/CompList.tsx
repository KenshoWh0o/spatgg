'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState, ViewTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSelectedLayoutSegment } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { Equalizer } from '@/components/stage/Equalizer';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { Link, useRouter } from '@/i18n/navigation';
import { fullArt } from '@/lib/art';
import { writeClipboard } from '@/lib/clipboard';
import type { CompRows, CompRowView } from '@/lib/comp-rows';
import type { StyleKey } from '@/lib/comps';
import { useEarlyInput } from '@/lib/early-input';
import { numbers } from '@/lib/format';
import { usePins } from '@/lib/pins';
import { useRemembered } from '@/lib/remember';
import { findRows, normalizeSearch } from '@/lib/search';
import styles from './CompList.module.css';

type StyleFilter = 'all' | 'reroll' | 'carry4' | 'carry5' | 'pinned';
const FILTERS: StyleFilter[] = ['all', 'reroll', 'carry4', 'carry5', 'pinned'];
const matchesStyle = (style: StyleKey, filter: StyleFilter) =>
  filter === 'all' || filter === 'pinned' || (filter === 'reroll' ? style.startsWith('reroll') : style === filter);

/**
 * Toutes les compos, par tier. Sur ordinateur, la liste reste à gauche de la fiche et garde sa position ; sur
 * téléphone, c'est la page. Chaque ligne est un vrai lien : la liste marche sans JavaScript.
 */
export function CompList({ rows, units }: CompRows) {
  const t = useTranslations('metaPage');
  const tu = useTranslations('ui');
  const tc = useTranslations('copy');
  const n = numbers(useLocale());
  const router = useRouter();
  const open = useSelectedLayoutSegment();
  const pins = usePins();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useRemembered('meta-style', FILTERS, 'all');
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEarlyInput(input, query, setQuery);

  const search = normalizeSearch(useDeferredValue(query));
  const { groups, beyond } = useMemo(() => {
    const found = findRows(rows, search, (row) => matchesStyle(row.style, filter) && (filter !== 'pinned' || pins.includes(row.id)));
    const byTier = new Map<string, CompRowView[]>();
    for (const row of found.rows) byTier.set(row.tier, [...(byTier.get(row.tier) ?? []), row]);
    return { groups: [...byTier], beyond: found.beyond };
  }, [rows, search, filter, pins]);
  const count = groups.reduce((sum, [, list]) => sum + list.length, 0);

  // Arrivée directe sur une fiche : sa ligne est visible dans la liste (qui a son propre défilement).
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box && row && box.scrollHeight > box.clientHeight + 1) box.scrollTop = row.offsetTop - box.clientHeight / 3;
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const onKeyDown = async (event: React.KeyboardEvent<HTMLDivElement>) => {
    const current = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-comp]') : null;
    if (!current || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[data-comp]')];
      const next = links[links.indexOf(current) + (event.key === 'ArrowDown' ? 1 : -1)];
      event.preventDefault();
      if (!next) return;
      next.focus();
      // La fiche suit seulement quand elle est affichée à côté : la liste a alors son propre défilement.
      if (getComputedStyle(event.currentTarget).overflowY === 'auto') router.replace(`/meta/${next.dataset.comp}`, { scroll: false });
    } else if (event.key.toLowerCase() === 'c') {
      const row = rows.find((x) => x.id === current.dataset.comp);
      if (row?.code) setNotice((await writeClipboard(row.code)) ? tc('done') : tc('failed'));
    }
  };

  return (
    <section className={styles.panel} aria-label={t('listLabel')}>
      <div className={styles.tools}>
        <label className={controls.field}>
          <Icon name="search" small />
          <span className="sr-only">{t('filterLabel')}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('filterPlaceholder')}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
          />
        </label>
        <fieldset className={styles.filters}>
          <legend className="sr-only">{t('styleLabel')}</legend>
          {FILTERS.map((key) => (
            <label key={key} className={controls.chip}>
              <input type="radio" name="style" value={key} checked={filter === key} onChange={() => setFilter(key)} />
              {key === 'pinned' ? <Icon name="pin" small /> : null}
              {key === 'pinned' ? (
                <span className="sr-only">{t('pinned')}</span>
              ) : (
                t(`filters.${key}`)
              )}
            </label>
          ))}
        </fieldset>
      </div>

      <div ref={list} className={styles.scroll} onKeyDown={onKeyDown}>
        <p className="sr-only" role="status">
          {t('count', { count })}
        </p>
        {beyond ? <Beyond /> : null}
        {groups.map(([tier, group]) => (
          <section key={tier} className={styles.group} aria-labelledby={`tier-${tier}`}>
            <h2 id={`tier-${tier}`} className={styles.tier}>
              <span className="sr-only">{tu('tier', { tier })}</span>
              <span aria-hidden="true">
                <TierMark tier={tier as CompRowView['tier']} />
              </span>
              <span className={styles.tierText}>{t(`tierText.${tier as CompRowView['tier']}`)}</span>
            </h2>
            <ul>
              {group.map((row) => (
                <li key={row.id} className={styles.row} data-tier={row.tier}>
                  <Link
                    href={`/meta/${row.id}`}
                    art={fullArt(row.art)}
                    className={styles.link}
                    data-comp={row.id}
                    aria-current={open === row.id ? 'page' : undefined}
                    scroll
                  >
                    {/* Fiche ouverte à côté : c'est son en-tête qui porte le nom. La clé force l'échange entre les deux. */}
                    <ViewTransition
                      key={open === row.id ? 'ouverte' : 'fermée'}
                      name={open === row.id ? undefined : `art-${row.id}`}
                      share="morph"
                      default="none"
                    >
                      <span className={styles.art} aria-hidden="true">
                        <img src={row.art} alt="" width={256} height={256} loading="lazy" decoding="async" style={{ objectPosition: row.at }} />
                      </span>
                    </ViewTransition>
                    <span className={styles.name}>
                      <span className={styles.lead}>{row.lead}</span> <span className={styles.trait}>{row.trait}</span>
                    </span>
                    <span className={styles.avg} data-tier={row.tier}>
                      {row.trend && row.trend !== 'steady' ? (
                        <span className={styles.trend} data-way={row.trend} title={t(row.trend === 'up' ? 'trendUp' : 'trendDown')}>
                          <span className="sr-only">{t(row.trend === 'up' ? 'trendUp' : 'trendDown')}, </span>
                        </span>
                      ) : null}
                      {n.place(row.avg)}
                      <span className="sr-only"> {tu('avg')}</span>
                    </span>
                    <span className={styles.board}>
                      {row.units.map(([id, star], i) => (
                        <Portrait
                          key={`${id}-${i}`}
                          unit={{ id, ...units[id] }}
                          size="xs"
                          stars={star === 3 ? 3 : 0}
                        />
                      ))}
                    </span>
                    <span className={styles.eq}>
                      <Equalizer places={row.places} hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {count === 0 ? (
          <div className={styles.empty}>
            <p>{filter === 'pinned' && !pins.length ? t('noPinned') : t('none')}</p>
            <button
              type="button"
              className={controls.button}
              onClick={() => {
                setQuery('');
                setFilter('all');
                input.current?.focus();
              }}
            >
              {t('clear')}
            </button>
          </div>
        ) : null}
        <p className={styles.keys}>{t('keys')}</p>
      </div>
      <p role="status" className={styles.notice} data-shown={notice ? true : undefined}>
        {notice}
      </p>
    </section>
  );
}
