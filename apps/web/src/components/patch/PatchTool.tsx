'use client';

import { startTransition, useCallback, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { SearchHead } from '@/components/search/SearchHead';
import { usePageSearch } from '@/components/search/use-page-search';
import filters from '@/components/stats/Filters.module.css';
import { Beyond } from '@/components/ui/Beyond';
import controls from '@/components/ui/controls.module.css';
import { Drop } from '@/components/ui/Drop';
import { Menu } from '@/components/ui/Menu';
import { PhoneParts } from '@/components/ui/PhoneParts';
import { say } from '@/components/ui/Said';
import { FAMILIES, listChanges, WAYS, type Family, type Way } from '@/lib/patch-filter';
import type { PatchRow as Row } from '@/lib/patch-view';
import { usePins } from '@/lib/pins';
import { sharePage } from '@/lib/share';
import { PatchRow } from './PatchRow';
import styles from './PatchTool.module.css';
import { WaySign } from './WaySign';

type Part = 'changes' | 'meta';

/** Partager la page ou son image ; l'une et l'autre sans ouvrir de fenêtre. */
function Share({ title, card, file }: { title: string; card: string; file: string }) {
  const t = useTranslations('patchPage.share');
  const tp = useTranslations('player.share');
  const share = async () => {
    const how = await sharePage(title);
    if (how !== 'shared') say(tp(how === 'copied' ? 'linkDone' : 'linkFailed'));
  };
  return (
    <Drop
      className={`${controls.button} ${controls.square}`}
      face={
        <>
          <Icon name="share" small />
          <span className="sr-only">{t('action')}</span>
        </>
      }
    >
      <button type="button" onClick={share}>
        <Icon name="share" small />
        {t('link')}
      </button>
      <a href={card} download={file}>
        <Icon name="download" small />
        {t('image')}
      </a>
    </Drop>
  );
}

/**
 * La page d'un patch : tous ses changements, une ligne chacun, et à côté ce que la méta en a fait (`meta` ; au téléphone,
 * une seconde partie). On garde une famille, un sens, ce qui touche ses compos épinglées, ou ce qu'on cherche ; chaque
 * filtre dit combien de lignes il montrerait. Une adresse (#champion-ahri) mène à sa ligne, même si un filtre la cache.
 */
export function PatchTool({
  title,
  versions,
  date,
  summary,
  share,
  rows,
  meta,
}: {
  title: ReactNode;
  versions: ReactNode;
  date: string;
  summary: ReactNode;
  share: { title: string; card: string; file: string } | null;
  rows: Row[];
  meta: ReactNode;
}) {
  const t = useTranslations('patchPage');
  const pins = usePins();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const search = usePageSearch(input);
  const query = useDeferredValue(search.query);
  const [family, setFamily] = useState<Family | 'all'>('all');
  const [way, setWay] = useState<Way | 'all'>('all');
  const [mine, setMine] = useState(false);
  const [part, setPart] = useState<Part>('changes');
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [target, setTarget] = useState<{ id: string; go: boolean } | null>(null);

  const { list, counts, beyond } = useMemo(
    () => listChanges(rows, { family, way, mine: mine && pins.length > 0, query, pins }),
    [rows, family, way, mine, query, pins],
  );
  const whole = list.length === rows.length;
  const reset = () => {
    setFamily('all');
    setWay('all');
    setMine(false);
    search.clear();
  };

  const onToggle = useCallback(
    (anchor: string) =>
      setOpened((old) => {
        const next = new Set(old);
        if (!next.delete(anchor)) next.add(anchor);
        return next;
      }),
    [],
  );
  const onLit = useCallback(() => setTarget(null), []);

  // On arrive par une adresse : tout ce qui pourrait cacher l'endroit s'efface, et sa ligne s'ouvre.
  const jump = useEffectEvent((moved: boolean) => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const row = rows.some((r) => r.anchor === id);
    if (!row && !FAMILIES.some((key) => key === id)) return;
    startTransition(() => {
      reset();
      setPart('changes');
      if (row) setOpened((old) => new Set(old).add(id));
      // Page fraîche et complète : le navigateur y est déjà allé tout seul, on ne le reprend pas au lecteur.
      setTarget({ id, go: moved || !whole || part !== 'changes' });
    });
  });
  useLayoutEffect(() => {
    const onHash = () => jump(true);
    jump(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // La liste complète revient quand le navigateur a le temps de la dessiner : on n'y va qu'une fois qu'elle est là.
  const gone = useRef<object | null>(null);
  useEffect(() => {
    if (!target?.go || gone.current === target || !whole || part !== 'changes') return;
    gone.current = target;
    box.current!.querySelector(`#${CSS.escape(target.id)}`)?.scrollIntoView();
  }, [target, whole, part]);

  const families = ['all', ...FAMILIES.filter((key) => rows.some((row) => row.kind === key))] as const;
  const ways = WAYS.filter((key) => rows.some((row) => row.way === key));

  return (
    <div ref={box}>
      <SearchHead
        title={title}
        beside={versions}
        note={date}
        search={search}
        input={input}
        label={t('list.search')}
        placeholder={t('list.placeholder')}
      >
        {share ? <Share {...share} /> : null}
      </SearchHead>
      {summary}

      <PhoneParts<Part>
        label={t('sections.label')}
        className={styles.parts}
        choice={{ shown: part, show: setPart }}
        parts={[
          {
            key: 'changes',
            label: t('sections.changes'),
            content: (
              <div className={`${filters.slide} ${styles.filters}`}>
                <div role="group" aria-label={t('list.familyLabel')} className={`${controls.segments} ${styles.wide}`}>
                  {families.map((key) => (
                    <button key={key} type="button" className={controls.segment} aria-pressed={family === key} onClick={() => setFamily(key)}>
                      {t(`sections.${key}`)} <span className={styles.count}>{counts.family[key]}</span>
                    </button>
                  ))}
                </div>
                <Menu
                  className={styles.phone}
                  label={t('list.familyLabel')}
                  value={family}
                  options={families.map((key) => ({ value: key, label: `${t(`sections.${key}`)} ${counts.family[key]}` }))}
                  onPick={setFamily}
                />
                <div role="group" aria-label={t('list.wayLabel')} className={controls.chips}>
                  {ways.map((key) => (
                    <button key={key} type="button" className={controls.chip} aria-pressed={way === key} onClick={() => setWay(way === key ? 'all' : key)}>
                      <WaySign way={key} />
                      {/* Un triangle se lit seul au téléphone ; un losange, non. */}
                      <span className={key === 'other' ? undefined : styles.word}>{t(`wayNames.${key}`)}</span>{' '}
                      <span className={styles.count}>{counts.way[key]}</span>
                    </button>
                  ))}
                  {pins.length ? (
                    <button type="button" className={controls.chip} aria-pressed={mine} onClick={() => setMine(!mine)}>
                      <Icon name="pin" small solid={mine} />
                      {t('list.mine')} <span className={styles.count}>{counts.mine}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ),
          },
          {
            key: 'changes',
            label: t('sections.changes'),
            content: (
              <div className={styles.list}>
                <p className="sr-only" role="status">
                  {t('list.shown', { count: list.length })}
                </p>
                {beyond ? <Beyond /> : null}
                {FAMILIES.map((kind) => {
                  const own = list.filter((row) => row.kind === kind);
                  if (!own.length) return null;
                  const measured = own.some((row) => row.shift || row.on);
                  const played = own.some((row) => row.comps.length || row.holders.length);
                  return (
                    <section key={kind} id={kind} className={styles.family} aria-labelledby={`${kind}-titre`} data-family={kind}>
                      <div className={styles.head}>
                        <h2 id={`${kind}-titre`}>
                          {t(`sections.${kind}`)} <span className={styles.count}>{own.length}</span>
                        </h2>
                        {kind === 'augment' ? <p>{t('list.augmentText')}</p> : null}
                        {measured ? (
                          <p className={styles.measured} aria-hidden="true">
                            {t('list.effect')}
                          </p>
                        ) : null}
                        {played ? (
                          <p className={styles.played} aria-hidden="true">
                            {t(kind === 'item' ? 'row.played' : 'row.comps')}
                          </p>
                        ) : null}
                      </div>
                      <ul>
                        {own.map((row) => (
                          <PatchRow key={row.anchor} row={row} open={opened.has(row.anchor)} lit={target?.id === row.anchor} onToggle={onToggle} onLit={onLit} />
                        ))}
                      </ul>
                    </section>
                  );
                })}
                {list.length ? null : (
                  <div className={styles.none}>
                    <p>{t('list.none')}</p>
                    <button
                      type="button"
                      className={controls.button}
                      onClick={() => {
                        reset();
                        input.current?.focus({ preventScroll: true });
                      }}
                    >
                      {t('list.clear')}
                    </button>
                  </div>
                )}
              </div>
            ),
          },
          ...(meta ? [{ key: 'meta' as const, label: t('sections.meta'), content: meta }] : []),
        ]}
      />
    </div>
  );
}
