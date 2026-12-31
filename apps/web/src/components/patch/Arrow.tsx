import styles from './Arrow.module.css';

/** La flèche de « avant → après », dessinée : la police du site n'a pas ce signe. */
export const Arrow = () => <span className={styles.arrow} aria-hidden="true" />;
