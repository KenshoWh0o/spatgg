import type { ReactNode } from 'react';
import styles from './PageHero.module.css';

type Props = {
  /** Illustration nette du set (charte : « l'illustration d'en-tête de la page Méta »). */
  art: string;
  title: string;
  /** Échantillon de la page (« Patch 19.1, 2 999 parties analysées ») : pastille sur ordinateur, ligne sous le titre sur mobile. */
  kicker?: string;
  /** Phrase d'introduction : sur ordinateur seulement, comme la maquette (le mobile n'a que la ligne d'échantillon). */
  intro?: string;
  /** Puces de filtres sous le titre. */
  children?: ReactNode;
};

/**
 * En-tête illustré d'une page de liste (maquettes meta-mobile et meta-ordinateur) : l'illustration nette
 * remplit le haut de l'écran sur mobile et la droite sur ordinateur, fondue vers le fond violet ;
 * le titre et les filtres se posent dessus.
 */
export function PageHero({ art, title, kicker, intro, children }: Props) {
  return (
    <div className={styles.hero}>
      <div className={styles.art} aria-hidden="true">
        <img src={art} alt="" className={styles.image} decoding="async" fetchPriority="high" />
      </div>
      <h1 className={styles.title}>{title}</h1>
      {kicker ? <p className={styles.kicker}>{kicker}</p> : null}
      {intro ? <p className={styles.intro}>{intro}</p> : null}
      {children ? <div className={styles.filters}>{children}</div> : null}
    </div>
  );
}
