'use client';

import { useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Portrait } from '@/components/stage/Portrait';
import controls from '@/components/ui/controls.module.css';
import type { RollData, RollUnit } from '@/lib/reroll-tool';
import { normalizeSearch } from '@/lib/search';
import styles from './ChampionPicker.module.css';

/** Le bouton du champion choisi, et la fenêtre où l'on en choisit un autre : on tape trois lettres, Entrée. */
export function ChampionPicker({ data, unit, onPick }: { data: RollData; unit: RollUnit; onPick: (id: string) => void }) {
  const t = useTranslations('reroll');
  const tu = useTranslations('ui');
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(data.units.map((u) => [u.id, u])), [data]);
  const text = normalizeSearch(query);
  const found = text ? data.units.filter((u) => u.keys.includes(text)) : data.units;
  const groups = [
    ...(text ? [] : [{ key: 'popular', title: t('popular'), units: data.popular.map((id) => byId.get(id)!) }]),
    ...[...new Set(found.map((u) => u.cost))].map((cost) => ({
      key: String(cost),
      title: tu('cost', { cost }),
      units: found.filter((u) => u.cost === cost),
    })),
  ];
  const pick = (id: string) => {
    dialog.current?.close();
    onPick(id);
  };
  return (
    <>
      <button type="button" className={styles.open} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Portrait unit={unit} size="xl" named={false} tip={false} />
        <span>
          <strong>{unit.name}</strong>
          <span>{tu('cost', { cost: unit.cost })}</span>
        </span>
        <span className={styles.change}>{t('change')}</span>
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={t('pickTitle')}
        onClose={() => setQuery('')}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        <div className={styles.sheet}>
          <form
            role="search"
            className={styles.search}
            onSubmit={(event) => {
              event.preventDefault();
              if (text && found.length) pick(found[0].id);
            }}
          >
            <label className={controls.field}>
              <Icon name="search" small />
              <span className="sr-only">{t('pickTitle')}</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('placeholder')}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                // La fenêtre s'ouvre pour chercher : on tape tout de suite.
                autoFocus
              />
            </label>
            <button type="button" className={`${controls.button} ${controls.square} ${controls.quiet}`} aria-label={tu('close')} onClick={() => dialog.current?.close()}>
              <Icon name="close" />
            </button>
          </form>
          <div className={styles.bank}>
            {groups.length ? null : <p>{t('nobody')}</p>}
            {groups.map((group) => (
              <section key={group.key} aria-label={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.units.map((u) => (
                    <li key={u.id}>
                      <button type="button" aria-current={u.id === unit.id || undefined} onClick={() => pick(u.id)}>
                        <Portrait unit={u} named={false} tip={false} />
                        <span>{u.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
