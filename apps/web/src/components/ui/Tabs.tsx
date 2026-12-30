'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import controls from './controls.module.css';

/**
 * Onglets : une seule entrée au clavier, puis ← → (et Début, Fin) pour changer. Sans JavaScript, le panneau de
 * départ reste lisible.
 */
export function Tabs({
  label,
  items,
  initial = 0,
  className,
}: {
  label: string;
  items: { key: string; label: ReactNode; panel: ReactNode }[];
  initial?: number;
  className?: string;
}) {
  const id = useId();
  const [active, setActive] = useState(Math.min(Math.max(initial, 0), items.length - 1));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = items.length - 1;
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: last }[event.key];
    if (next == null) return;
    event.preventDefault();
    const index = (next + items.length) % items.length;
    setActive(index);
    buttons.current[index]?.focus();
  };

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} className={controls.segments} onKeyDown={onKeyDown}>
        {items.map((item, i) => (
          <button
            key={item.key}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-controls={`${id}-panel-${i}`}
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            className={controls.segment}
            onClick={() => setActive(i)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, i) => (
        <div key={item.key} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} hidden={i !== active}>
          {item.panel}
        </div>
      ))}
    </div>
  );
}
