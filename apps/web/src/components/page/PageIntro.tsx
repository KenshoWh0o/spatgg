import type { ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import styles from './PageIntro.module.css';

type Props = {
  title: string;
  intro?: string;
  /** Lien « Retour » (pages d'outils) ; absent sur l'accueil. */
  back?: { href: string; label: string };
  size?: 'hero' | 'page';
  children?: ReactNode;
};

/** Titre de page en police de titre (Archivo resserrée), phrase d'introduction et, si besoin, bouton rond « Retour ». */
export function PageIntro({ title, intro, back, size = 'page', children }: Props) {
  return (
    <div className={`${styles.intro} ${size === 'hero' ? styles.hero : ''}`}>
      {back ? (
        <Link href={back.href} className={styles.back} aria-label={back.label}>
          <Icon name="back" />
        </Link>
      ) : null}
      <h1 className={styles.title}>{title}</h1>
      {intro ? <p className={styles.text}>{intro}</p> : null}
      {children}
    </div>
  );
}
