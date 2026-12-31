import styles from './StepMark.module.css';

/** Un palier de trait : le nombre d'unités qu'il demande, dans un hexagone du métal qu'il a dans le jeu (voir TraitMark). */
export const StepMark = ({ count, style }: { count: number; style: number }) => (
  <span className={styles.step} data-style={style}>
    {count}
  </span>
);
