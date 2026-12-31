'use client';

import { useEffect, useState } from 'react';
import styles from './Said.module.css';

const EVENT = 'spatgg:dit';
/** Le temps de lire une phrase, ou de recopier un code à la main (millisecondes). */
const SHORT = 2600;
const LONG = 12000;
type Message = { text: string; long: boolean };

/** Dit une phrase brève au-dessus de la page : « Code copié ». `long` : elle reste, et son texte se sélectionne. */
export const say = (text: string, long = false) => window.dispatchEvent(new CustomEvent<Message>(EVENT, { detail: { text, long } }));

/** L'endroit où ces phrases s'affichent. Monté une fois pour tout le site ; une seule phrase à la fois. */
export function Said() {
  const [said, setSaid] = useState<Message | null>(null);
  useEffect(() => {
    let timer = 0;
    const onSay = (event: Event) => {
      const { detail } = event as CustomEvent<Message>;
      window.clearTimeout(timer);
      setSaid(detail);
      timer = window.setTimeout(() => setSaid(null), detail.long ? LONG : SHORT);
    };
    window.addEventListener(EVENT, onSay);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(EVENT, onSay);
    };
  }, []);
  return (
    <p role="status" className={styles.said} data-shown={said ? true : undefined} data-long={said?.long || undefined}>
      {said?.text}
    </p>
  );
}
