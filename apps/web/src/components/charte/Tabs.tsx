'use client';

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './Tabs.module.css';

export type TabItem = { id: string; label: string };

type Props = {
  items: TabItem[];
  label: string;
  defaultValue?: string;
  /** Onglet choisi, si le parent le pilote (sinon Tabs garde son propre état). */
  value?: string;
  onChange?: (id: string) => void;
  /** Préfixe des id des panneaux (aria-controls) ; le consommateur rend les panneaux. */
  panelIdPrefix?: string;
};

/**
 * Onglets en verre (charte : Tabs). 2 à 5 onglets, libellés d'un mot.
 * Clavier : flèches gauche/droite, Début, Fin. État exposé par aria-selected.
 */
export function Tabs({ items, label, defaultValue, value: controlled, onChange, panelIdPrefix }: Props) {
  const [inner, setInner] = useState(defaultValue ?? items[0]?.id);
  const value = controlled ?? inner;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();

  const select = (index: number) => {
    const item = items[index];
    if (!item) return;
    setInner(item.id);
    onChange?.(item.id);
    refs.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    const next =
      event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    select(next);
  };

  return (
    <div role="tablist" aria-label={label} className={styles.tabs}>
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            id={`${base}-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelIdPrefix ? `${panelIdPrefix}-${item.id}` : undefined}
            tabIndex={selected ? 0 : -1}
            className={styles.tab}
            onClick={() => select(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
