import styles from './AmbientArt.module.css';

/**
 * Copie minuscule d'une illustration locale (dossier `ambient`, 48 px de large, environ 1 Ko) :
 * floutée de 26 px, elle rend comme l'originale et ne retarde pas l'affichage de la page.
 */
export function ambientSrc(art: string): string {
  return art.startsWith('/game/') && art.includes('/art/') ? art.replace('/art/', '/ambient/') : art;
}

/**
 * Illustration du set floutée en haut de page, qui se fond dans le fond violet (maquettes).
 * Décorative : invisible pour les lecteurs d'écran.
 */
export function AmbientArt({ src }: { src: string }) {
  return (
    <div className={styles.ambient} aria-hidden="true">
      <img src={ambientSrc(src)} alt="" className={styles.image} decoding="async" />
    </div>
  );
}
