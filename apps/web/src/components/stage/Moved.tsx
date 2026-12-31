import styles from './Moved.module.css';

/** Une flèche devant une place moyenne : le patch l'a déplacée, au-delà de la marge d'erreur. `text` le dit en entier. */
export const Moved = ({ way, text }: { way: 'up' | 'down'; text: string }) => (
  <span className={styles.moved} data-way={way} data-moved="" data-tip={`text:${text}`}>
    <span className="sr-only">{text} </span>
  </span>
);
