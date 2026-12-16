'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import styles from './SearchButton.module.css';

/** Nom de l'événement qui ouvre la palette de recherche (écouté par CommandPalette). */
export const SEARCH_EVENT = 'spatgg:search';

const noSubscription = () => () => {};
const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Bouton de recherche de l'en-tête : un faux champ « Rechercher » avec le raccourci sur ordinateur,
 * une loupe de 44 px sur mobile. Il ne cherche rien lui-même : il demande l'ouverture de la palette.
 */
export function SearchButton() {
  const t = useTranslations('nav');
  // Le raccourci affiché suit le clavier : ⌘ sur Mac, Ctrl ailleurs (Ctrl K marche partout).
  // Le serveur ne connaît pas le clavier : il rend « Ctrl K », le navigateur corrige après hydratation.
  const mac = useSyncExternalStore(noSubscription, isApplePlatform, () => false);
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={t('search')}
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => window.dispatchEvent(new CustomEvent(SEARCH_EVENT))}
    >
      <Icon name="search" className={styles.icon} />
      <span className={styles.label} aria-hidden="true">
        {t('search')}
      </span>
      <kbd className={styles.shortcut} aria-hidden="true">
        {mac ? '⌘ K' : 'Ctrl K'}
      </kbd>
    </button>
  );
}
