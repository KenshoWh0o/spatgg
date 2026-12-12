import type { ComponentPropsWithoutRef } from 'react';
import styles from './GlassPanel.module.css';

type Props = ComponentPropsWithoutRef<'div'> & {
  /** Flou d'arrière-plan : seulement quand le panneau est posé sur une illustration. */
  overImage?: boolean;
  active?: boolean;
};

/**
 * Panneau en verre dépoli (charte : GlassPanel). Sur un fond uni, pas de flou (simple glass-fill).
 * Jamais derrière de longs tableaux de chiffres.
 */
export function GlassPanel({ overImage = false, active = false, className, ...rest }: Props) {
  const classes = [styles.glass, overImage && styles.blur, active && styles.active, className]
    .filter(Boolean)
    .join(' ');
  return <div className={classes} {...rest} />;
}
