'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Icon, type IconName } from '@/components/icons/Icon';
import { useGo } from '@/i18n/use-go';
import { PlaceTile } from '@/components/stage/PlaceTile';
import controls from '@/components/ui/controls.module.css';
import { lowerFirst } from '@/lib/format';
import { loadJson } from '@/lib/json-loader';
import { parseRiotId, playerHref } from '@/lib/players/address';
import { useRecentPlayers } from '@/lib/players/recent';
import { usePlayerSuggestions } from '@/lib/players/suggest';
import type { FoundPlayer } from '@/lib/players/types';
import { nearEntries, searchEntries, type Found, type SearchEntry } from '@/lib/search';
import { SEARCH_EVENT } from './SearchButton';
import styles from './CommandPalette.module.css';

/** Un joueur connu de la base, ou l'adresse d'un « Nom#TAG » tapé en entier. */
type PlayerEntry = { kind: 'player'; label: string; sub: string; href: string; places: number[] };
type Entry = Found | PlayerEntry;
/** Un titre, et ce qu'il annonce ; sans titre, les résultats de ce qu'on tape, le plus proche d'abord. */
type Group = { title: string | null; entries: Entry[] };

type Data = { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; entries: SearchEntry[] };

/** Joueurs suivis ou vus proposés avant qu'on tape. */
const MINE = 5;

/**
 * Recherche de tout le site : joueurs, compos, champions, traits, objets, augments et pages. S'ouvre avec Ctrl+K (⌘K
 * sur Mac), même depuis un champ, ou par le bouton Rechercher : un panneau sur ordinateur, tout l'écran au téléphone.
 * ↑ ↓ choisissent, Entrée ouvre, Échap ferme et rend le focus à l'élément d'avant. Les données se chargent à la première
 * ouverture ; les joueurs viennent de la base à chaque frappe, sans retenir le reste s'ils tardent.
 */
export function CommandPalette() {
  const t = useTranslations('search');
  const locale = useLocale();
  const format = useFormatter();
  const { go: visit, marker } = useGo();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [data, setData] = useState<Data>({ status: 'idle' });
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();

  const [opened, setOpened] = useState(false);
  const found = usePlayerSuggestions(query, opened);

  const recent = useRecentPlayers();
  const typed = query.trim();

  const groups = useMemo<Group[]>(() => {
    const things = data.status === 'ready' ? data.entries : [];
    if (!typed) {
      const mine = recent.slice(0, MINE).map(
        (p): PlayerEntry => ({ kind: 'player', label: `${p.name}#${p.tag}`, sub: t(p.followed ? 'playerFollowed' : 'playerSeen'), href: playerHref(p), places: p.places }),
      );
      const shown = searchEntries(things, '');
      return [
        { title: t('groups.players'), entries: mine },
        { title: t('groups.comps'), entries: shown.filter((entry) => entry.kind !== 'page') },
        { title: t('groups.pages'), entries: shown.filter((entry) => entry.kind === 'page') },
      ].filter((group) => group.entries.length);
    }
    const riotId = parseRiotId(typed);
    const same = (p: FoundPlayer) =>
      riotId && p.name.toLowerCase() === riotId.name.toLowerCase() && p.tag.toLowerCase() === riotId.tag.toLowerCase();
    const players = found.players.map(
      (p): PlayerEntry => ({
        kind: 'player',
        label: `${p.name}#${p.tag}`,
        sub: t('playerSub', { games: p.games }),
        href: playerHref(p),
        places: p.places,
      }),
    );
    if (riotId && !found.players.some(same)) {
      const label = `${riotId.name}#${riotId.tag}`;
      players.unshift({ kind: 'player', label, sub: t('playerOpenSub'), href: playerHref(riotId), places: [] });
    }
    const entries = searchEntries(things, typed);
    // Un « # » : on cherche quelqu'un. Sinon, le jeu d'abord, puis cinq joueurs au plus.
    const exact = typed.includes('#') ? players : [...entries.slice(0, players.length ? 7 : 12), ...players.slice(0, 5)];
    if (exact.length) return [{ title: null, entries: exact }];
    // Rien, joueurs compris : peut-être une faute de frappe.
    const near = found.status === 'loading' ? [] : nearEntries(things, typed);
    return near.length ? [{ title: t('near', { query: typed }), entries: near }] : [];
  }, [data, typed, found, recent, t]);
  const results = groups.flatMap((group) => group.entries);

  const load = useCallback(() => {
    setData({ status: 'loading' });
    loadJson<SearchEntry[]>(`/api/search/${locale}`).then(
      (entries) => setData({ status: 'ready', entries }),
      () => setData({ status: 'error' }),
    );
  }, [locale]);

  const open = useCallback(() => {
    const box = dialog.current;
    if (!box) return;
    if (!box.open) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      box.showModal();
      setOpened(true);
    }
    input.current?.focus();
    input.current?.select();
    if (data.status === 'idle' || data.status === 'error') load();
  }, [data.status, load]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open();
      }
    };
    const onSearch = (event: Event) => {
      const typed = event instanceof CustomEvent && typeof event.detail === 'string' ? event.detail : '';
      if (typed) setQuery(typed);
      open();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(SEARCH_EVENT, onSearch);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(SEARCH_EVENT, onSearch);
    };
  }, [open]);

  const close = () => dialog.current?.close();

  const go = (entry: Entry) => {
    close();
    visit(entry.href);
  };

  const move = (next: number) => {
    if (!results.length) return;
    const index = (next + results.length) % results.length;
    setActive(index);
    document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') move(active + 1);
    else if (event.key === 'ArrowUp') move(active - 1);
    else if (event.key === 'Enter' && results[active]) go(results[active]);
    else return;
    event.preventDefault();
  };

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={t('title')}
      onClose={() => {
        setOpened(false);
        setQuery('');
        setActive(0);
        previousFocus.current?.focus();
      }}
      // Un clic sur le fond (hors du panneau) ferme la palette.
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className={styles.panel}>
        <div className={styles.field}>
          <button type="button" className={`${styles.side} ${styles.phone}`} onClick={close} aria-label={t('close')}>
            <Icon name="back" />
          </button>
          <span className={styles.wide}>
            <Icon name="search" />
          </span>
          <input
            ref={input}
            className={styles.input}
            role="combobox"
            aria-label={t('label')}
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
            placeholder={t('placeholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          {query ? (
            <button
              type="button"
              className={`${styles.side} ${styles.phone}`}
              onClick={() => {
                setQuery('');
                setActive(0);
                input.current?.focus();
              }}
              aria-label={t('clear')}
            >
              <Icon name="close" />
            </button>
          ) : null}
          <button type="button" className={`${styles.side} ${styles.wide}`} onClick={close} aria-label={t('close')}>
            <Icon name="close" />
          </button>
        </div>

        {data.status === 'loading' ? (
          <p className={styles.status} role="status">
            {t('loading')}
          </p>
        ) : null}
        {data.status === 'error' ? (
          <div className={styles.status} role="alert">
            <p>{t('error')}</p>
            <button type="button" className={controls.button} onClick={load}>
              {t('retry')}
            </button>
          </div>
        ) : null}
        <p className="sr-only" role="status">
          {opened && typed ? t('results', { count: results.length }) : ''}
        </p>
        {data.status === 'ready' && !results.length && found.status !== 'loading' ? (
          <p className={styles.status}>
            {t('empty', { query: typed })}
          </p>
        ) : null}
        {/* Un doigt qui parcourt la liste n'a plus besoin du clavier : il rend sa place aux résultats. */}
        <div id={listId} role="listbox" aria-label={t('label')} className={styles.list} onTouchMove={() => input.current?.blur()}>
          {groups.map(({ title, entries }, g) => {
            const before = groups.slice(0, g).reduce((sum, group) => sum + group.entries.length, 0);
            return (
              <ul key={title} role={title ? 'group' : 'presentation'} aria-labelledby={title ? `${listId}-titre-${g}` : undefined}>
                {title ? (
                  <li id={`${listId}-titre-${g}`} role="presentation" className={styles.heading}>
                    {title}
                  </li>
                ) : null}
                {entries.map((entry, i) => {
                  const index = before + i;
                  return (
                    <li
                      key={`${index}-${entry.href}`}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === active}
                      className={styles.option}
                      onMouseMove={() => index !== active && setActive(index)}
                      onClick={() => go(entry)}
                    >
                      <span className={styles.visual} data-kind={entry.kind} data-cost={costOf(entry)}>
                        {entry.kind === 'page' ? (
                          <Icon name={entry.icon as IconName} />
                        ) : entry.kind === 'player' ? (
                          <Icon name="players" />
                        ) : entry.icon ? (
                          <img src={entry.icon} alt="" loading="lazy" decoding="async" />
                        ) : (
                          <Icon name="info" />
                        )}
                      </span>
                      <span className={styles.text}>
                        <span className={styles.label}>{entry.label}</span>
                        <span className={styles.sub}>
                          {'why' in entry && entry.why ? t('with', { names: format.list(entry.why), sub: lowerFirst(entry.sub) }) : entry.sub}
                        </span>
                      </span>
                      {entry.kind === 'player' && entry.places.length ? (
                        <span className={styles.places} aria-hidden="true">
                          {entry.places.map((place, k) => (
                            <PlaceTile key={k} place={place} size="sm" />
                          ))}
                        </span>
                      ) : typed ? (
                        <span className={styles.kind}>{t(`kinds.${entry.kind}`)}</span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            );
          })}
        </div>

        <p className={styles.hint} aria-hidden="true">
          {t('hint')}
        </p>
      </div>
      {marker}
    </dialog>
  );
}

const costOf = (entry: Entry) =>
  'cost' in entry && entry.cost != null ? (entry.cost > 5 ? 7 : entry.cost) : undefined;
