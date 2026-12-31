'use client';

import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { ItemIcon } from '@/components/stage/ItemIcon';
import controls from '@/components/ui/controls.module.css';
import { add, BEST, bestAims, bestSlams, countAll, EMPTY, findThings, LIMITS, listOf, make, remove, type Have, type HaveKind, type HaveList } from '@/lib/have';
import { HAND_PANEL } from './Hand';
import { nameOf, Pad, Thing, type Known } from './Pad';
import styles from './HandPanel.module.css';
import type { Hand, Parts } from './use-hand';

const BANKS = ['components', 'emblems', 'items', 'units'] as const satisfies readonly HaveList[];
const ITEM_GROUPS = ['standard', 'artifact', 'other', 'radiant'] as const satisfies readonly HaveKind[];
/** Ordre de la main : comme on les a, du plus courant au plus précieux. */
const TRAY: HaveList[] = ['components', 'items', 'emblems', 'units'];

type Group = { key: string; title: (typeof ITEM_GROUPS)[number] | number | null; ids: string[] };

/**
 * Le panneau « Mes objets ». Téléphone : sous le pouce, au-dessus de la barre. Ordinateur : une bande entre les filtres et
 * la liste. Trois façons d'ajouter : toucher une case, taper un nom puis Entrée, ou dire « Fait » à un objet proposé.
 */
export function HandPanel({ hand, parts, onChange }: { hand: Hand; parts: Parts; onChange: (next: Have) => void }) {
  const t = useTranslations('metaPage.hand');
  const tu = useTranslations('ui');
  const locale = useLocale();
  const { have, bank, data, failed } = hand;
  const known: Known = useMemo(() => data ?? { items: parts, units: {} }, [data, parts]);
  const [query, setQuery] = useState('');
  /** Téléphone : le clavier prend le bas de l'écran, le panneau monte en haut tant qu'on tape. */
  const [typing, setTyping] = useState(false);
  const [wanted, setWanted] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const tray = useRef<HTMLUListElement>(null);

  const total = countAll(have);
  const searching = query.trim() !== '';
  const found = useMemo(() => findThings(query, known), [query, known]);
  const ideas: { item: string; top: number; missing?: string }[] = useMemo(() => (data ? [...bestSlams(have, data), ...bestAims(have, data)] : []), [have, data]);
  const idea = ideas.find(({ item }) => item === wanted) ?? ideas[0];

  const groups: Group[] = useMemo(() => {
    const items = Object.entries(known.items);
    const ofKind = (kind: HaveKind) => items.flatMap(([id, item]) => (item.kind === kind ? [id] : []));
    if (bank === 'components') return [{ key: 'components', title: null, ids: ofKind('component') }];
    if (!data) return [];
    const traitOf = (id: string) => data.traits[data.items[id].trait ?? '']?.name ?? '';
    if (bank === 'emblems') return [{ key: 'emblems', title: null, ids: ofKind('emblem').sort((a, b) => traitOf(a).localeCompare(traitOf(b), locale)) }];
    if (bank === 'items') return ITEM_GROUPS.map((kind) => ({ key: kind, title: kind, ids: ofKind(kind) }));
    const costs = [...new Set(Object.values(data.units).map((u) => u.cost))];
    return costs.map((cost) => ({ key: `${cost}`, title: cost, ids: Object.keys(data.units).filter((id) => data.units[id].cost === cost) }));
  }, [bank, data, known, locale]);

  /** Change la main ; si le bouton touché disparaît, le focus passe à son voisin et ne se perd pas. */
  const replace = (next: Have, neighbour?: { at: number }) => {
    const held = document.activeElement;
    flushSync(() => onChange(next));
    if (!held || held.isConnected) return;
    const buttons = neighbour ? tray.current?.querySelectorAll('button') : null;
    const heir = buttons?.[Math.min(neighbour!.at, buttons.length - 1)] ?? panel.current;
    heir?.focus({ preventScroll: true });
  };
  /** Composants et emblèmes : chaque appui en ajoute un. Objets et champions : on l'a, ou on ne l'a pas. */
  const press = (id: string) => {
    const list = listOf(id, known)!;
    const single = list === 'items' || list === 'units';
    onChange(single && have[list].includes(id) ? remove(have, id) : add(have, id, known));
    if (searching) setQuery('');
  };
  const pads = (ids: string[], named: boolean) =>
    ids.map((id) => {
      const list = listOf(id, known)!;
      return (
        <li key={id}>
          <Pad id={id} known={known} count={have[list].filter((x) => x === id).length} full={have[list].length >= LIMITS[list]} named={named} onPress={() => press(id)} />
        </li>
      );
    });

  const onTabKey = (event: React.KeyboardEvent<HTMLElement>) => {
    const at = BANKS.indexOf(bank);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: BANKS.length - 1 }[event.key];
    if (next == null) return;
    event.preventDefault();
    const to = (next + BANKS.length) % BANKS.length;
    hand.setBank(BANKS[to]);
    event.currentTarget.querySelectorAll('button')[to]?.focus();
  };

  return (
    <section
      ref={panel}
      id={HAND_PANEL}
      tabIndex={-1}
      aria-label={t('title')}
      className={styles.panel}
      data-hand-panel=""
      data-tip-fixed=""
      data-typing={typing || searching || undefined}
    >
      <div className={styles.top}>
        {total ? (
          <ul ref={tray} className={styles.tray} aria-label={t('tray')}>
            {TRAY.flatMap((list) => [...new Set(have[list])].map((id) => ({ id, count: have[list].filter((x) => x === id).length })))
              .filter(({ id }) => known.items[id] ?? known.units[id])
              .map(({ id, count }, at) => (
                <li key={id}>
                  <button type="button" className={styles.held} onClick={() => replace(remove(have, id), { at })}>
                    <Thing id={id} known={known} />
                    <span className="sr-only">{t('remove', { name: nameOf(id, known) })}</span>
                    {count > 1 ? <span className={styles.times}>{count}</span> : null}
                    <span className={styles.cross}>
                      <Icon name="close" small />
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        ) : (
          <p className={styles.lead}>{t('lead')}</p>
        )}
        {total ? (
          <button type="button" className={`${controls.button} ${controls.quiet} ${styles.clear}`} onClick={() => replace(EMPTY)}>
            {t('clear')}
          </button>
        ) : null}
        <button type="button" className={`${controls.button} ${controls.square} ${styles.close}`} aria-label={t('close')} onClick={() => hand.toggle(false)}>
          <Icon name="down" small />
        </button>
      </div>

      <div className={styles.body}>
        {failed ? (
          <p className={styles.offline} role="status">
            {t('offline')}{' '}
            <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={hand.load}>
              {t('retry')}
            </button>
          </p>
        ) : null}

        {idea && data ? (
          <div role="group" aria-label={t('ideas')} className={styles.ideas}>
            <div className={styles.picks}>
              {ideas.map(({ item, missing }) => (
                <button key={item} type="button" className={styles.pick} aria-pressed={item === idea.item} data-short={missing ? '' : undefined} onClick={() => setWanted(item)}>
                  <ItemIcon item={{ id: item, ...data.items[item] }} />
                  {missing ? (
                    <>
                      <span className="sr-only">{t('needs', { name: data.items[missing].short! })}</span>
                      <img src={data.items[missing].icon} alt="" width={64} height={64} className={styles.missing} />
                    </>
                  ) : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`${controls.button} ${styles.done}`}
              onClick={() => replace(idea.missing ? add(have, idea.missing, data) : make(have, idea.item, data))}
            >
              <span>
                {t(idea.missing ? 'got' : 'done')}
                <span className="sr-only">{t('of', { name: nameOf(idea.missing ?? idea.item, data) })}</span>
              </span>
            </button>
            <p className={styles.what} role="status">
              <span>
                {idea.missing
                  ? t.rich('aim', { b: (name) => <b>{name}</b>, item: nameOf(idea.item, data), part: data.items[idea.missing].short! })
                  : t.rich('craft', { b: (name) => <b>{name}</b>, item: nameOf(idea.item, data) })}
              </span>
              <small>{t('top', { top: idea.top, total: BEST })}</small>
            </p>
          </div>
        ) : null}

        <div className={styles.add} data-bank={bank} data-searching={searching || undefined}>
          <div role="tablist" aria-label={t('banksLabel')} className={`${controls.segments} ${styles.tabs}`} onKeyDown={onTabKey}>
            {BANKS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`main-${key}`}
                aria-selected={bank === key}
                aria-controls="main-touches"
                tabIndex={bank === key ? 0 : -1}
                className={controls.segment}
                onClick={() => {
                  hand.setBank(key);
                  setQuery('');
                }}
              >
                {t(`banks.${key}`)}
              </button>
            ))}
          </div>
          <form
            role="search"
            className={styles.search}
            onSubmit={(event) => {
              event.preventDefault();
              if (!found.length) return;
              onChange(add(have, found[0], known));
              setQuery('');
            }}
          >
            <label className={controls.field}>
              <Icon name="plus" small />
              <span className="sr-only">{t('search')}</span>
              <input
                ref={field}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                onKeyDown={(event) => {
                  if (event.key !== 'Escape' || !query) return;
                  event.preventDefault();
                  event.stopPropagation();
                  setQuery('');
                }}
                placeholder={t('placeholder')}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
              />
            </label>
          </form>
          {/* Le champ garde le clavier ouvert quand on touche une case : le panneau ne bouge pas sous le doigt. */}
          <div
            role="tabpanel"
            id="main-touches"
            aria-labelledby={`main-${bank}`}
            className={styles.bank}
            onMouseDown={(event) => {
              if (typing) event.preventDefault();
            }}
          >
            {searching ? (
              <>
                <p className={styles.hint} role="status">
                  {found.length ? t('enter', { name: nameOf(found[0], known) }) : t('noMatch')}
                </p>
                <ul className={styles.pads} data-named="">
                  {pads(found, true)}
                </ul>
              </>
            ) : groups.length ? (
              groups.map(({ key, title, ids }) => (
                <div key={key} role={title ? 'group' : undefined} aria-labelledby={title ? `main-groupe-${key}` : undefined}>
                  {title ? (
                    <h2 id={`main-groupe-${key}`} className={styles.group}>
                      {typeof title === 'number' ? tu('cost', { cost: title }) : t(`groups.${title}`)}
                    </h2>
                  ) : null}
                  <ul className={styles.pads} data-named={title ? undefined : ''}>
                    {pads(ids, !title)}
                  </ul>
                </div>
              ))
            ) : failed ? null : (
              <p className={styles.hint}>{t('loading')}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
