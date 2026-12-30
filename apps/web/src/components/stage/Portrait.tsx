import type { ReactNode } from 'react';
import { Stars } from './Stars';
import styles from './Portrait.module.css';

/** Ce qu'il faut pour montrer un champion : aucune autre donnée ne part au navigateur. */
export type UnitView = { id: string; name: string; cost: number; icon: string };
export type ItemView = { id: string; name: string; icon: string };

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * Portrait d'un champion, bordé de sa couleur de coût, avec ses étoiles (au-dessus) et ses objets (dessous).
 * `lead` : porteur mis en avant. L'infobulle (survol, focus, appui long) dit son coût, ses traits et son sort.
 */
export function Portrait({
  unit,
  size = 'md',
  stars = 0,
  items = [],
  dim = false,
  tip = true,
  named = true,
  children,
}: {
  unit: UnitView;
  size?: Size;
  stars?: number;
  items?: ItemView[];
  dim?: boolean;
  tip?: boolean;
  /** Faux quand le nom du champion est déjà écrit à côté : l'image devient décorative. */
  named?: boolean;
  children?: ReactNode;
}) {
  return (
    <span
      className={`${styles.unit} ${styles[size]}`}
      data-cost={unit.cost > 5 ? 7 : unit.cost}
      data-dim={dim || undefined}
      data-tip={tip ? `unit:${unit.id}` : undefined}
    >
      {stars > 0 ? <Stars count={stars} className={styles.stars} /> : null}
      <span className={styles.frame}>
        <img src={unit.icon} alt={named ? unit.name : ''} width={64} height={64} loading="lazy" decoding="async" />
      </span>
      {items.length > 0 ? (
        <span className={styles.items}>
          {items.map((item, i) => (
            <img
              key={`${item.id}-${i}`}
              src={item.icon}
              alt={item.name}
              width={32}
              height={32}
              loading="lazy"
              decoding="async"
              data-tip={tip ? `item:${item.id}` : undefined}
            />
          ))}
        </span>
      ) : null}
      {children}
    </span>
  );
}
