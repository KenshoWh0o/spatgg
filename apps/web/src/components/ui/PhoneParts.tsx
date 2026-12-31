'use client';

import { useState, type ReactNode } from 'react';
import controls from './controls.module.css';
import styles from './PhoneParts.module.css';

/**
 * Les parties d'une page. Ordinateur : toutes affichées, rangées par la page (`className`). Téléphone : une à la fois,
 * choisie en haut. Une même partie peut tenir en plusieurs blocs : ils ont la même `key` et se montrent ensemble.
 */
export function PhoneParts({ label, parts, className }: { label: string; parts: { key: string; label: string; content: ReactNode }[]; className?: string }) {
  const [shown, setShown] = useState(parts[0].key);
  const choices = parts.filter((part, i) => parts.findIndex((other) => other.key === part.key) === i);
  return (
    <>
      <div role="group" aria-label={label} className={`${controls.segments} ${styles.choice}`}>
        {choices.map((part) => (
          <button key={part.key} type="button" className={controls.segment} aria-pressed={part.key === shown} onClick={() => setShown(part.key)}>
            {part.label}
          </button>
        ))}
      </div>
      <div className={className ? `${styles.parts} ${className}` : styles.parts}>
        {parts.map((part, i) => (
          <div key={i} className={styles.part} data-part={part.key} data-shown={part.key === shown || undefined}>
            {part.content}
          </div>
        ))}
      </div>
    </>
  );
}
