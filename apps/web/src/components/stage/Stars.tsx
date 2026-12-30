import styles from './Stars.module.css';

/** Étoiles d'une unité : une forme par étoile, et la couleur du jeu (bronze, argent, or). */
export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span className={className ? `${styles.stars} ${className}` : styles.stars} data-stars={Math.min(count, 4)}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}
