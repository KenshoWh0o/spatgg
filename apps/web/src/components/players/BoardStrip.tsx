import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import type { BoardLine } from '@/lib/players/profile';
import { leadUnits } from '@/lib/players/series';
import styles from './BoardStrip.module.css';

/**
 * Le plateau final, toujours sur une seule ligne : unités du moins cher au plus cher, avec étoiles et objets. Un
 * plateau plus rempli rétrécit ses portraits plutôt que de passer à la ligne. `short` : au téléphone, seulement les trois
 * unités qui portent la partie.
 */
export function BoardStrip({ units, short = false }: { units: BoardLine['units']; short?: boolean }) {
  const lead = short ? leadUnits(units) : null;
  return (
    <span className={short ? `${styles.units} ${styles.short}` : styles.units} style={{ ['--count' as string]: units.length }}>
      {units.map((u, i) => {
        const portrait = <Portrait key={i} unit={u.unit} size="sm" stars={u.stars} items={u.items} />;
        return lead && !lead.has(i) ? (
          <span key={i} className={styles.rest}>
            {portrait}
          </span>
        ) : (
          portrait
        );
      })}
    </span>
  );
}

/** Traits actifs, du palier le plus haut au plus bas. Un trait qu'une seule unité allume n'a pas besoin de son compte. */
export function TraitStrip({ traits, max = 3 }: { traits: BoardLine['traits']; max?: number }) {
  return (
    <span className={styles.traits}>
      {traits.slice(0, max).map((x) => (
        <TraitMark key={x.trait.id} trait={x.trait} style={x.style} count={x.count > 1 ? x.count : undefined} />
      ))}
    </span>
  );
}
