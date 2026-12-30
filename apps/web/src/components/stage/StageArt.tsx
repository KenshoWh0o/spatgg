import { ViewTransition, type CSSProperties } from 'react';
import type { Focus } from '@/lib/art';
import { HeroImage } from './HeroImage';
import styles from './StageArt.module.css';

export type ArtView = { id: string; art: string; focus: Focus };

/**
 * L'écran de scène : une à trois illustrations en tranches obliques. Côté texte, l'image se dissout en points
 * lumineux, comme sur le mur de LED de l'affiche du set. Décoratif : le nom est toujours écrit à côté.
 * `morph` : nom de transition, pour que la vignette d'une ligne devienne l'en-tête de la fiche.
 * `dots` : le mur de points seul, sans l'image nette (une scène où personne n'est monté).
 * `wide` : la scène n'existe que sur grand écran, un téléphone ne la télécharge pas.
 */
export function StageArt({
  arts,
  morph,
  dots = false,
  wide = false,
  className,
}: {
  arts: ArtView[];
  morph?: string;
  dots?: boolean;
  wide?: boolean;
  className?: string;
}) {
  const shares = arts.length === 1 ? [1] : arts.length === 2 ? [0.62, 0.38] : [0.48, 0.28, 0.24];
  const slices = (
    <>
      {arts.slice(0, 3).map((art, i) => (
        <span key={art.id} className={styles.slice} style={{ flexGrow: shares[i] * 100 }}>
          <HeroImage
            src={art.art}
            size={512}
            priority={i === 0}
            wide={wide}
            style={{ '--fx': art.focus[0], '--fy': art.focus[1] } as CSSProperties}
          />
        </span>
      ))}
    </>
  );
  const stage = (
    <div className={className ? `${styles.stage} ${className}` : styles.stage} aria-hidden="true">
      <div className={styles.led}>{slices}</div>
      {dots ? null : <div className={styles.screen}>{slices}</div>}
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
