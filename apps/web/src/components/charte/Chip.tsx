'use client';

import { useState, type ReactNode } from 'react';
import styles from './Chip.module.css';

type Props = {
  children: ReactNode;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
};

/** Puce de filtre (charte : Tabs, puces). État exposé par aria-pressed. */
export function Chip({ children, defaultPressed = false, onPressedChange }: Props) {
  const [pressed, setPressed] = useState(defaultPressed);
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={styles.chip}
      onClick={() => {
        setPressed(!pressed);
        onPressedChange?.(!pressed);
      }}
    >
      {children}
    </button>
  );
}
