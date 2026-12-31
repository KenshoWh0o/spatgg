import type { Way } from '@/lib/patch-filter';
import styles from './WaySign.module.css';

/** Le sens d'un changement : une forme et une couleur, jamais la couleur seule. `text` : le mot, pour qui ne les voit pas. */
export const WaySign = ({ way, text }: { way: Way; text?: string }) => (
  <span className={styles.sign} data-way={way}>
    {text ? <span className="sr-only">{text}</span> : null}
  </span>
);
