import type { ItemView } from './Portrait';
import styles from './ItemIcon.module.css';

/** Icône d'un objet ou d'un composant ; `count` : nombre d'exemplaires. L'infobulle donne l'effet et la recette. */
export function ItemIcon({
  item,
  size = 'md',
  count,
  named = true,
  tip = true,
}: {
  item: ItemView;
  size?: 'sm' | 'md' | 'lg';
  count?: string;
  named?: boolean;
  tip?: boolean;
}) {
  return (
    <span className={`${styles.item} ${styles[size]}`} data-tip={tip ? `item:${item.id}` : undefined}>
      <img src={item.icon} alt={named ? item.name : ''} width={64} height={64} loading="lazy" decoding="async" />
      {count ? <span className={styles.count}>{count}</span> : null}
    </span>
  );
}
