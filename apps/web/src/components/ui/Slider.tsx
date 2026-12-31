'use client';

import { useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { useEarlyInput } from '@/lib/early-input';
import styles from './Slider.module.css';

type RangeProps = {
  id: string;
  value: number;
  max: number;
  step?: number;
  /** La valeur telle qu'on l'entend. */
  said: string;
  describedBy?: string;
  onChange: (value: number) => void;
  className?: string;
};

/** La glissière seule, pour qui range autrement son nom et sa valeur (la courbe du reroll). C'est celle du navigateur. */
export function Range({ id, value, max, step = 1, said, describedBy, onChange, className }: RangeProps) {
  const input = useRef<HTMLInputElement>(null);
  const change = (text: string) => onChange(Number(text));
  useEarlyInput(input, String(value), change);
  return (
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
      aria-describedby={describedBy}
      className={className ? `${styles.range} ${className}` : styles.range}
      style={{ '--at': max ? value / max : 0 } as CSSProperties}
      onChange={(event) => change(event.target.value)}
    />
  );
}

/** Un réglage : son nom, sa valeur écrite, sa glissière. */
export function Slider({ label, shown, hint, ...range }: Omit<RangeProps, 'id' | 'describedBy' | 'className'> & { label: string; shown: ReactNode; hint?: string }) {
  const id = useId();
  return (
    <div className={styles.slider}>
      <div className={styles.head}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{shown}</output>
      </div>
      <Range {...range} id={id} describedBy={hint ? `${id}-aide` : undefined} />
      {hint ? (
        <p id={`${id}-aide`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
