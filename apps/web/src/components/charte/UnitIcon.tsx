import { useTranslations } from 'next-intl';
import styles from './UnitIcon.module.css';

/** Un objet porté : `id` sert à son infobulle (data-tip « item:<id> »). */
export type UnitItem = { id: string; src: string; name: string };
export type UnitSize = 'board' | 'card' | 'history' | 'hero' | 'carry' | 'row';

export type UnitIconProps = {
  /** Identifiant du champion : son infobulle s'ouvre au survol, au focus et à l'appui long (data-tip). */
  id: string;
  /** Image du champion (Data Dragon, copie locale à chaque patch). */
  src: string;
  name: string;
  /** Coût en PO : 1 à 5, et 7 (dégradé prismatique pour tout coût au-delà de 5). */
  cost: number;
  stars?: 1 | 2 | 3;
  /** Jusqu'à 3 objets, toujours sous l'unité qui les porte. */
  items?: UnitItem[];
  size?: UnitSize;
  /** Nom écrit sous l'unité (plateau final d'une fiche compo). */
  showName?: boolean;
};

const costClass = (cost: number) => (cost > 5 ? styles.c7 : styles[`c${Math.max(1, cost)}`]);

/** Portrait d'unité bordé de la couleur de son coût, étoiles au-dessus, objets dessous (charte : UnitIcon). */
export function UnitIcon({ id, src, name, cost, stars = 1, items = [], size = 'board', showName = false }: UnitIconProps) {
  const t = useTranslations('ui');
  const shown = items.slice(0, 3);
  return (
    <span className={`${styles.unit} ${styles[size]}`}>
      <span className={styles.stars} aria-hidden={stars < 2}>
        {stars >= 2 ? (
          <>
            <span aria-hidden="true">{'★'.repeat(stars)}</span>
            <span className="sr-only">{t('stars', { count: stars })}</span>
          </>
        ) : null}
      </span>
      {/* Le nom, le coût et les traits sont dans l'infobulle (TipLayer) : pas de title, qui doublerait la bulle. */}
      <span className={`${styles.frame} ${costClass(cost)}`} data-tip={`unit:${id}`}>
        <img src={src} alt={name} className={styles.face} loading="lazy" decoding="async" />
      </span>
      {shown.length > 0 ? (
        // role="img" : le groupe d'objets se lit comme une seule image décrite (« Objets : … »).
        <span
          role="img"
          className={styles.items}
          aria-label={t('items', { items: shown.map((i) => i.name).join(', ') })}
        >
          {shown.map((item, index) => (
            <img
              key={`${item.id}-${index}`}
              src={item.src}
              alt=""
              data-tip={`item:${item.id}`}
              className={styles.item}
              loading="lazy"
              decoding="async"
            />
          ))}
        </span>
      ) : (
        <span className={styles.itemsEmpty} />
      )}
      {showName ? (
        <span className={styles.name} aria-hidden="true">
          {name}
        </span>
      ) : null}
    </span>
  );
}
