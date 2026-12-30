'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Stars } from '@/components/stage/Stars';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { canHold, MAX_ITEMS, unitTraits, type BoardUnit, type PlannerIndex, type PoolChampion, type Stars as StarCount } from '@/lib/planner';
import { hasWords, searchKeys, wordsOf } from '@/lib/search';
import styles from './UnitEditor.module.css';

const BANKS = ['gear', 'emblems', 'all'] as const;
type Bank = (typeof BANKS)[number];
const STARS: StarCount[] = [1, 2, 3];

/** Le champion choisi : ses étoiles, sa forme, ses objets. Ce qu'il porte d'habitude vient d'abord. */
export function UnitEditor({
  unit,
  champion,
  index,
  onChange,
  onRemove,
  onClose,
}: {
  unit: BoardUnit;
  champion: PoolChampion;
  index: PlannerIndex;
  onChange: (unit: BoardUnit) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const t = useTranslations('planner');
  const tu = useTranslations('ui');
  const [bank, setBank] = useState<Bank>('gear');
  const [query, setQuery] = useState('');
  const held = unit.items ?? [];
  const view = (id: string) => ({ id, name: index.items.get(id)?.name ?? id, icon: index.items.get(id)?.icon ?? '' });
  const setItems = (items: string[]) => onChange({ ...unit, items: items.length ? items : undefined });
  const traits = unitTraits(unit, champion).flatMap((id) => index.traits.get(id)?.name ?? []);
  const wearsTrio = champion.trio.length === held.length && champion.trio.every((id) => held.includes(id));

  const keys = useMemo(() => new Map([...index.items].map(([id, item]) => [id, searchKeys([item.name, item.alias ?? ''])])), [index]);
  const words = wordsOf(query);
  const offered: Record<Bank, string[]> = {
    gear: champion.gear,
    emblems: [...index.emblems.keys()],
    all: words.length ? [...keys].filter(([, key]) => hasWords(key, words)).map(([id]) => id) : [...index.items].filter(([, i]) => i.kind === 'standard').map(([id]) => id),
  };

  return (
    <section className={styles.editor} aria-labelledby="choisi">
      <header>
        <Portrait unit={champion} size="lg" named={false} />
        <div className={styles.who}>
          <h2 id="choisi">
            <Link href={champion.href}>{champion.name}</Link>
          </h2>
          <p>{traits.join(', ')}</p>
        </div>
        <button type="button" className={controls.button} onClick={onRemove}>
          <Icon name="trash" small />
          <span className={styles.wide}>{t('remove')}</span>
        </button>
        <button type="button" className={`${controls.button} ${controls.quiet} ${controls.square}`} onClick={onClose} aria-label={tu('close')}>
          <Icon name="close" />
        </button>
      </header>

      <div className={styles.line}>
        <fieldset className={controls.segments}>
          <legend className="sr-only">{t('starsLabel')}</legend>
          {STARS.map((stars) => (
            <button
              key={stars}
              type="button"
              className={controls.segment}
              aria-pressed={unit.stars === stars}
              aria-label={tu('stars', { count: stars })}
              onClick={() => onChange({ ...unit, stars })}
            >
              <Stars count={stars} />
            </button>
          ))}
        </fieldset>
        <ul className={styles.slots} aria-label={t('slotsLabel')}>
          {Array.from({ length: MAX_ITEMS }, (_, i) =>
            held[i] ? (
              <li key={i}>
                <button type="button" className={styles.item} onClick={() => setItems(held.filter((_, k) => k !== i))}>
                  <ItemIcon item={view(held[i])} size="lg" named={false} />
                  <span className="sr-only">{t('takeOff', { name: view(held[i]).name })}</span>
                  <span className={styles.cross}>
                    <Icon name="close" small />
                  </span>
                </button>
              </li>
            ) : (
              <li key={i} className={styles.slot} aria-hidden="true" />
            ),
          )}
        </ul>
      </div>

      {champion.forms.length ? (
        <fieldset className={controls.chips}>
          <legend>{t('formLabel')}</legend>
          {champion.forms.map((form) => (
            <button
              key={form}
              type="button"
              className={controls.chip}
              aria-pressed={(unit.form ?? champion.forms[0]) === form}
              onClick={() => onChange({ ...unit, form })}
            >
              {index.traits.get(form)?.name}
            </button>
          ))}
        </fieldset>
      ) : null}

      <div className={styles.shelf}>
        <div className={controls.segments} role="group" aria-label={t('banksLabel')}>
          {BANKS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={bank === key} onClick={() => setBank(key)}>
              {t(`banks.${key}`)}
            </button>
          ))}
        </div>
        {bank === 'gear' && champion.trio.length === MAX_ITEMS && !wearsTrio ? (
          <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={() => setItems(champion.trio)}>
            {t('wearTrio')}
          </button>
        ) : null}
        {bank === 'all' ? (
          <label className={`${controls.field} ${styles.find}`}>
            <Icon name="search" small />
            <span className="sr-only">{t('itemSearch')}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('itemPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        ) : null}
      </div>
      {offered[bank].length ? (
        <ul className={styles.items}>
          {offered[bank].map((id) => {
            const can = canHold(unit, id, { champions: index.units, emblems: index.emblems });
            return (
              <li key={id}>
                <button
                  type="button"
                  className={styles.item}
                  aria-label={view(id).name}
                  aria-disabled={can ? undefined : true}
                  onClick={() => (can ? setItems([...held, id]) : undefined)}
                >
                  <ItemIcon item={view(id)} size="lg" named={false} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.none}>{bank === 'gear' ? t('noGear') : t('noItem')}</p>
      )}
      {held.length >= MAX_ITEMS ? <p className={styles.none}>{t('full')}</p> : null}
    </section>
  );
}
