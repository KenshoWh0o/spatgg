'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Stars } from '@/components/stage/Stars';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { canHold, MAX_ITEMS, unitTraits, type BoardUnit, type PlannerIndex, type Stars as StarCount } from '@/lib/planner';
import { isCalm, isWide } from '@/lib/screen';
import { hasWords, searchKeys, wordsOf } from '@/lib/search';
import styles from './UnitEditor.module.css';

const BANKS = ['gear', 'emblems', 'all'] as const;
type Bank = (typeof BANKS)[number];
const STARS: StarCount[] = [1, 2, 3];

/**
 * Le champion choisi : ses étoiles, sa forme, ses objets. Ce qu'il porte d'habitude vient d'abord. Ordinateur : sous le
 * plateau. Téléphone : un panneau au-dessus de la barre du bas ; il ne cache jamais le plateau.
 */
export function UnitEditor({
  unit,
  index,
  onChange,
  onRemove,
  onClose,
}: {
  unit: BoardUnit;
  index: PlannerIndex;
  onChange: (unit: BoardUnit) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const t = useTranslations('planner');
  const tu = useTranslations('ui');
  const champion = index.units.get(unit.id)!;
  const [bank, setBank] = useState<Bank>('gear');
  const [query, setQuery] = useState('');
  /** Téléphone : le clavier prend le bas de l'écran, le panneau monte en haut tant qu'on tape. */
  const [typing, setTyping] = useState(false);
  const panel = useRef<HTMLElement>(null);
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

  // Au téléphone, la page monte de ce qu'il faut pour que le plateau entier reste au-dessus du panneau.
  useLayoutEffect(() => {
    if (isWide()) return;
    const board = document.querySelector('[data-board]')?.getBoundingClientRect();
    const covered = Math.ceil((board?.bottom ?? 0) - panel.current!.getBoundingClientRect().top);
    if (covered > 0) window.scrollBy({ top: covered, behavior: isCalm() ? 'auto' : 'smooth' });
  }, [bank]);

  return (
    <section ref={panel} className={styles.editor} aria-labelledby="choisi" data-tip-fixed="" data-typing={typing || undefined}>
      <header>
        <Portrait unit={champion} named={false} tip={false} />
        <div className={styles.who}>
          <h2 id="choisi">
            <Link href={champion.href} data-tip={`unit:${unit.id}`}>
              {champion.name}
            </Link>
          </h2>
          <p>{[tu('cost', { cost: champion.cost }), ...traits].join(', ')}</p>
        </div>
        <button type="button" className={`${controls.button} ${controls.square}`} data-tip={`text:${t('remove')}`} onClick={onRemove}>
          <Icon name="trash" small />
          <span className="sr-only">{t('remove')}</span>
        </button>
        <button type="button" className={`${controls.button} ${controls.square}`} onClick={onClose}>
          <Icon name="close" small />
          <span className="sr-only">{tu('close')}</span>
        </button>
      </header>

      <div className={styles.wears}>
        <div className={controls.segments} role="group" aria-label={t('starsLabel')}>
          {STARS.map((stars) => (
            <button key={stars} type="button" className={controls.segment} aria-pressed={unit.stars === stars} aria-label={tu('stars', { count: stars })} onClick={() => onChange({ ...unit, stars })}>
              <Stars count={stars} />
            </button>
          ))}
        </div>
        <ul className={styles.slots} aria-label={t('slotsLabel')}>
          {Array.from({ length: MAX_ITEMS }, (_, i) =>
            held[i] ? (
              <li key={i}>
                <button type="button" onClick={() => setItems(held.filter((_, k) => k !== i))}>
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
        {champion.trio.length === MAX_ITEMS && !wearsTrio ? (
          <button type="button" className={`${controls.button} ${controls.quiet} ${styles.trio}`} onClick={() => setItems(champion.trio)}>
            {t('wearTrio')}
          </button>
        ) : null}
      </div>

      {champion.forms.length ? (
        <div className={controls.chips} role="group" aria-label={t('formLabel')}>
          {champion.forms.map((form) => (
            <button key={form} type="button" className={controls.chip} aria-pressed={(unit.form ?? champion.forms[0]) === form} onClick={() => onChange({ ...unit, form })}>
              {index.traits.get(form)?.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className={styles.shelf}>
        <div className={controls.segments} role="group" aria-label={t('banksLabel')}>
          {BANKS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={bank === key} onClick={() => setBank(key)}>
              {t(`banks.${key}`)}
            </button>
          ))}
        </div>
        {bank === 'all' ? (
          <label className={controls.field}>
            <Icon name="search" small />
            <span className="sr-only">{t('itemSearch')}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              placeholder={t('itemPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
          </label>
        ) : null}
      </div>
      {offered[bank].length ? (
        // Le champ garde le clavier ouvert quand on touche un objet : le panneau ne bouge pas sous le doigt.
        <ul className={styles.items} onMouseDown={(event) => (typing ? event.preventDefault() : undefined)}>
          {offered[bank].map((id) => {
            const can = canHold(unit, id, { champions: index.units, emblems: index.emblems });
            return (
              <li key={id}>
                <button type="button" aria-label={view(id).name} aria-disabled={can ? undefined : true} onClick={() => (can ? setItems([...held, id]) : undefined)}>
                  <ItemIcon item={view(id)} size="lg" named={false} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.quiet}>{bank === 'gear' ? t('noGear') : t('noItem')}</p>
      )}
      {held.length >= MAX_ITEMS ? <p className={styles.quiet}>{t('full')}</p> : null}
    </section>
  );
}
