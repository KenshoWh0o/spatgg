'use client';

import { useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { useEarlyInput } from '@/lib/early-input';
import { add, countAll, EMPTY, findThings, LIMITS, listOf, remove, type Have, type HaveData, type HaveKind, type HaveList } from '@/lib/have';
import { Pad, Thing } from './Pad';
import styles from './Sampler.module.css';

/** Les composants restent toujours sous les doigts ; le reste se choisit par onglet. */
const BANKS = ['emblems', 'items', 'units'] as const satisfies readonly HaveList[];
type Bank = (typeof BANKS)[number];
const ITEM_GROUPS = ['standard', 'artifact', 'other', 'radiant'] as const satisfies readonly HaveKind[];
/** Ordre de l'écran : comme on les a en main, du plus courant au plus précieux. */
const TRAY: HaveList[] = ['components', 'items', 'emblems', 'units'];

/**
 * Le sampler : un écran qui montre ce qu'on a, et des touches qui s'allument. Trois façons d'ajouter : appuyer sur
 * une touche, taper un nom puis Entrée, ou fabriquer un objet proposé à côté.
 */
export function Sampler({ data, have, onChange }: { data: HaveData; have: Have; onChange: (next: Have) => void }) {
  const t = useTranslations('havePage');
  const tu = useTranslations('ui');
  const locale = useLocale();
  const [bank, setBank] = useState<Bank>('emblems');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const tabs = useRef<Partial<Record<Bank, HTMLButtonElement | null>>>({});
  useEarlyInput(input, query, setQuery);

  const total = countAll(have);
  const found = useMemo(() => findThings(query, data), [query, data]);
  const nameOf = (id: string) => data.items[id]?.name ?? data.units[id].name;
  const searching = query.trim() !== '';

  const banks = useMemo(() => {
    const items = Object.entries(data.items);
    const ofKind = (kind: HaveKind) => items.flatMap(([id, item]) => (item.kind === kind ? [id] : []));
    const traitOf = (id: string) => data.traits[data.items[id].trait ?? '']?.name ?? '';
    const costs = [...new Set(Object.values(data.units).map((u) => u.cost))];
    return {
      emblems: [{ key: 'emblems', title: null, ids: ofKind('emblem').sort((a, b) => traitOf(a).localeCompare(traitOf(b), locale)) }],
      items: ITEM_GROUPS.map((kind) => ({ key: kind, title: kind, ids: ofKind(kind) })),
      units: costs.map((cost) => ({ key: `${cost}`, title: cost, ids: Object.keys(data.units).filter((id) => data.units[id].cost === cost) })),
    } satisfies Record<Bank, { key: string; title: (typeof ITEM_GROUPS)[number] | number | null; ids: string[] }[]>;
  }, [data, locale]);
  const components = useMemo(() => Object.keys(data.items).filter((id) => data.items[id].kind === 'component'), [data]);

  /** Composants et emblèmes : chaque appui en ajoute un. Objets et champions : on l'a, ou on ne l'a pas. */
  const press = (id: string) => {
    const list = listOf(id, data)!;
    const single = list === 'items' || list === 'units';
    onChange(single && have[list].includes(id) ? remove(have, id) : add(have, id, data));
  };
  const submit = () => {
    if (!found.length) return;
    onChange(add(have, found[0], data));
    setQuery('');
  };
  const pads = (ids: string[], named: boolean) =>
    ids.map((id) => {
      const list = listOf(id, data)!;
      return (
        <li key={id}>
          <Pad
            id={id}
            data={data}
            count={have[list].filter((x) => x === id).length}
            full={have[list].length >= LIMITS[list]}
            named={named}
            onPress={() => press(id)}
          />
        </li>
      );
    });

  const onTabKey = (event: React.KeyboardEvent) => {
    const at = BANKS.indexOf(bank);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: BANKS.length - 1 }[event.key];
    if (next == null) return;
    event.preventDefault();
    const key = BANKS[(next + BANKS.length) % BANKS.length];
    setBank(key);
    tabs.current[key]?.focus();
  };

  return (
    <section className={styles.sampler} aria-labelledby="titre">
      <div className={styles.screen}>
        <h1 id="titre">{t('title')}</h1>
        {total ? (
          <ul className={styles.tray} aria-label={t('trayLabel')}>
            {TRAY.flatMap((list) =>
              have[list].map((id, i) => (
                <li key={`${id}-${have[list].slice(0, i).filter((x) => x === id).length}`}>
                  <button type="button" className={styles.held} onClick={() => onChange(remove(have, id))}>
                    <Thing id={id} data={data} />
                    <span className="sr-only">{t('remove', { name: nameOf(id) })}</span>
                    <span className={styles.cross}>
                      <Icon name="close" small />
                    </span>
                  </button>
                </li>
              )),
            )}
          </ul>
        ) : (
          <p className={styles.lead}>{t('lead')}</p>
        )}
        <div className={styles.status}>
          <p role="status">{total ? t('count', { count: total }) : t('empty')}</p>
          {total ? (
            <button type="button" className={styles.clear} onClick={() => onChange(EMPTY)}>
              {t('clear')}
            </button>
          ) : null}
        </div>
      </div>

      <form
        className={styles.search}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className={controls.field}>
          <Icon name="plus" small />
          <span className="sr-only">{t('searchLabel')}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('');
            }}
            placeholder={t('placeholder')}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
          />
        </label>
      </form>

      {searching ? (
        <div className={styles.bank}>
          <p className={styles.hint} role="status">
            {found.length ? t('enter', { name: nameOf(found[0]) }) : t('noMatch')}
          </p>
          <ul className={`${styles.pads} ${styles.wide}`}>{pads(found, true)}</ul>
        </div>
      ) : (
        <>
          <ul className={`${styles.pads} ${styles.components}`} aria-label={t('banks.components')}>
            {pads(components, true)}
          </ul>
          <div role="tablist" aria-label={t('banksLabel')} className={`${controls.segments} ${styles.tabs}`} onKeyDown={onTabKey}>
            {BANKS.map((key) => (
              <button
                key={key}
                ref={(el) => {
                  tabs.current[key] = el;
                }}
                type="button"
                role="tab"
                id={`onglet-${key}`}
                aria-selected={bank === key}
                aria-controls="touches"
                tabIndex={bank === key ? 0 : -1}
                className={controls.segment}
                data-lit={have[key].length > 0 || undefined}
                onClick={() => setBank(key)}
              >
                {t(`banks.${key}`)}
              </button>
            ))}
          </div>
          <div className={styles.bank} role="tabpanel" id="touches" aria-labelledby={`onglet-${bank}`} data-bank={bank}>
            {banks[bank].map(({ key, title, ids }) => (
              <div key={key} role={title ? 'group' : undefined} aria-labelledby={title ? `groupe-${key}` : undefined}>
                {title ? (
                  <h2 id={`groupe-${key}`} className={styles.group}>
                    {typeof title === 'number' ? tu('cost', { cost: title }) : t(`groups.${title}`)}
                  </h2>
                ) : null}
                <ul className={styles.pads}>{pads(ids, bank === 'emblems')}</ul>
              </div>
            ))}
          </div>
        </>
      )}
      <a href="#resultats" className={styles.toResults} data-shown={total > 0 || undefined}>
        {t('toResults')}
        <Icon name="down" small />
      </a>
    </section>
  );
}
