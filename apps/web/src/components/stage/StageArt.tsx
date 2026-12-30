import { ViewTransition, type CSSProperties } from 'react';
import { focusPosition, type Focus } from '@/lib/art';
import styles from './StageArt.module.css';

export type ArtView = { id: string; art: string; focus: Focus };

/**
 * L'écran de scène : une à trois illustrations en tranches obliques. Côté texte, l'image se dissout en points
 * lumineux, comme sur le mur de LED de l'affiche du set. Décoratif : le nom est toujours écrit à côté.
 * `morph` : nom de transition, pour que la vignette d'une ligne devienne l'en-tête de la fiche.
 */
export function StageArt({
  arts,
  morph,
  ratio = 1.9,
  className,
}: {
  arts: ArtView[];
  morph?: string;
  /** Format approché de la scène entière (largeur / hauteur), pour cadrer les visages. */
  ratio?: number;
  className?: string;
}) {
  const shares = arts.length === 1 ? [1] : arts.length === 2 ? [0.62, 0.38] : [0.48, 0.28, 0.24];
  const slices = (
    <>
      {arts.slice(0, 3).map((art, i) => {
        const { x, y } = focusPosition(art.focus, ratio * shares[i]);
        return (
          <span key={art.id} className={styles.slice} style={{ flexGrow: shares[i] * 100 }}>
            <img
              src={art.art}
              alt=""
              width={512}
              height={512}
              decoding="async"
              fetchPriority={i === 0 ? 'high' : undefined}
              style={{ objectPosition: `${x}% ${y}%` } as CSSProperties}
            />
          </span>
        );
      })}
    </>
  );
  const stage = (
    <div className={className ? `${styles.stage} ${className}` : styles.stage} aria-hidden="true">
      <div className={styles.led}>{slices}</div>
      <div className={styles.screen}>{slices}</div>
    </div>
  );
  return morph ? (
    <ViewTransition name={morph} share="morph" default="none">
      {stage}
    </ViewTransition>
  ) : (
    stage
  );
}
