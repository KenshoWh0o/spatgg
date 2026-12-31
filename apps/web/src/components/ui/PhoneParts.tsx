'use client';

import { useState, type ReactNode } from 'react';
import controls from './controls.module.css';
import styles from './PhoneParts.module.css';

/**
 * Les parties d'une page. Ordinateur : toutes affichées, rangées par la page (`className`). Téléphone : une à la fois,
 * choisie en haut. Une même partie peut tenir en plusieurs blocs : ils ont la même `key` et se montrent ensemble. Une
 * partie seule n'a pas d'onglet. `choice` : pour une page qui doit pouvoir en changer elle-même.
 */
export function PhoneParts<Key extends string>({
  label,
  parts,
  className,
  choice,
}: {
  label: string;
  parts: { key: Key; label: string; content: ReactNode }[];
  className?: string;
  choice?: { shown: Key; show: (key: Key) => void };
}) {
  const [own, setOwn] = useState(parts[0].key);
  const { shown, show } = choice ?? { shown: own, show: setOwn };
  const choices = parts.filter((part, i) => parts.findIndex((other) => other.key === part.key) === i);
  return (
    <>
      {choices.length > 1 ? (
        <div role="group" aria-label={label} className={`${controls.segments} ${styles.choice}`}>
          {choices.map((part) => (
            <button key={part.key} type="button" className={controls.segment} aria-pressed={part.key === shown} onClick={() => show(part.key)}>
              {part.label}
            </button>
          ))}
        </div>
      ) : null}
      <div className={className}>
        {parts.map((part, i) => (
          <div key={i} className={styles.part} data-part={part.key} data-shown={part.key === shown || undefined}>
            {part.content}
          </div>
        ))}
      </div>
    </>
  );
}
