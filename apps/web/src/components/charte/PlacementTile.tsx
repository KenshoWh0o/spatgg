import { placeTone, type Place } from '@/lib/perf';
import perf from './perf.module.css';
import tile from './Tile.module.css';

export type TileSize = 'lg' | 'md' | 'sm';

/**
 * Tuile carrée d'une place de 1 à 8 (charte : PlacementTile). Le chiffre est toujours affiché,
 * la couleur seule ne suffit pas. Top 4 en couleur, 5 à 8 en ardoise.
 */
export function PlacementTile({ place, size = 'md', label }: { place: Place; size?: TileSize; label?: string }) {
  return (
    <span className={`${tile.tile} ${tile[size]} ${perf[placeTone(place)]}`} aria-label={label}>
      {place}
    </span>
  );
}
