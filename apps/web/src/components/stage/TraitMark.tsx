import styles from './TraitMark.module.css';

export type TraitView = { id: string; name: string; icon: string };

/**
 * Hexagone d'un trait, à la couleur de son palier comme dans le jeu (1 bronze, 2 argent, 3 unique, 4 or,
 * 5 chromatique ; 0 : inactif). `count` : nombre d'unités, écrit à côté.
 */
export function TraitMark({
  trait,
  style,
  count,
  size = 'md',
  tip = true,
  named = true,
}: {
  trait: TraitView;
  style: number;
  count?: number | string;
  size?: 'md' | 'lg';
  tip?: boolean;
  named?: boolean;
}) {
  return (
    <span className={`${styles.trait} ${styles[size]}`} data-style={style} data-tip={tip ? `trait:${trait.id}` : undefined}>
      <span className={styles.hex}>
        <span className={styles.glyph} style={{ ['--icon' as string]: `url(${trait.icon})` }} />
      </span>
      {named ? <span className="sr-only">{trait.name}</span> : null}
      {count != null ? <span className={styles.count}>{count}</span> : null}
    </span>
  );
}
