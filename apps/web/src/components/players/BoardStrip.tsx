import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import type { BoardLine } from '@/lib/players/profile';
import styles from './BoardStrip.module.css';

/**
 * Le plateau final, toujours sur une seule ligne : unités du moins cher au plus cher, avec étoiles et objets. Un
 * plateau plus rempli rétrécit ses portraits plutôt que de passer à la ligne.
 */
export function BoardStrip({ units }: { units: BoardLine['units'] }) {
  return (
    <span className={styles.units} style={{ ['--count' as string]: units.length }}>
      {units.map((u, i) => (
        <Portrait key={`${u.unit.id}-${i}`} unit={u.unit} stars={u.stars} items={u.items} />
      ))}
    </span>
  );
}

/** Traits actifs, du palier le plus haut au plus bas. */
export function TraitStrip({ traits, max = 3 }: { traits: BoardLine['traits']; max?: number }) {
  return (
    <span className={styles.traits}>
      {traits.slice(0, max).map((x) => (
        <TraitMark key={x.trait.id} trait={x.trait} style={x.style} count={x.count} />
      ))}
    </span>
  );
}
