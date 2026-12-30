import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import type { WallTile } from '@/lib/patch-view';
import styles from './PatchImage.module.css';

/** L'image d'un élément du patch, toujours de la même taille : portrait bordé de son coût, objet, signe d'un trait. */
export function PatchImage({
  tile: { id, ref, name, icon, unit },
  size = 'md',
  named = true,
  tip = true,
}: {
  tile: Pick<WallTile, 'id' | 'ref' | 'name' | 'icon' | 'unit'>;
  size?: 'sm' | 'md' | 'lg';
  named?: boolean;
  tip?: boolean;
}) {
  if (unit) return <Portrait unit={unit} size={size} named={named} tip={tip} />;
  const shared = { size: 'lg', named, tip } as const;
  return (
    <span className={styles.element} data-size={size}>
      {ref.startsWith('trait:') ? <TraitMark trait={{ id, name, icon }} style={0} {...shared} /> : <ItemIcon item={{ id, name, icon }} {...shared} />}
    </span>
  );
}
