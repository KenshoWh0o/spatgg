import type { Rich as RichText } from '@spatgg/game-data';
import styles from './Rich.module.css';

/** Texte du jeu : les valeurs gardent la couleur de ce qu'elles mesurent (dégâts, soins, or…). */
export function Rich({ text }: { text: RichText }) {
  return text.map((part, i) =>
    typeof part === 'string' ? (
      <span key={i} className={styles.text}>
        {part}
      </span>
    ) : (
      <span key={i} className={styles.tone} data-tone={part[1]}>
        {part[0]}
      </span>
    ),
  );
}
