'use client';

import { useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { useEarlyInput } from '@/lib/early-input';
import styles from './Fader.module.css';

/**
 * Un réglage de console : son nom, sa valeur écrite, et une glissière. La glissière est celle du navigateur : elle
 * marche au doigt, à la souris et au clavier.
 */
export function Fader({
  label,
  shown,
  hint,
  value,
  max,
  step = 1,
  said,
  onChange,
  className,
}: {
  label: ReactNode;
  /** La valeur telle qu'on la lit, à droite du nom. */
  shown?: ReactNode;
  hint?: ReactNode;
  value: number;
  max: number;
  step?: number;
  /** La valeur telle qu'on l'entend. */
  said: string;
  onChange: (value: number) => void;
  className?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const change = (text: string) => onChange(Number(text));
  useEarlyInput(input, String(value), change);
  return (
    <div className={className ? `${styles.fader} ${className}` : styles.fader}>
      <div className={styles.head}>
        <label htmlFor={id}>{label}</label>
        {shown === undefined ? null : <output htmlFor={id}>{shown}</output>}
      </div>
      <input
        ref={input}
        id={id}
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        disabled={max === 0}
        aria-valuetext={said}
        aria-describedby={hint ? `${id}-hint` : undefined}
        style={{ '--at': max ? value / max : 0 } as CSSProperties}
        onChange={(event) => change(event.target.value)}
      />
      {hint ? (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
