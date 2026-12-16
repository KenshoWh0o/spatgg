'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import styles from './SearchButton.module.css';

/** Nom de l'événement qui ouvre la palette de recherche (écouté par CommandPalette). */
export const SEARCH_EVENT = 'spatgg:search';

const noSubscription = () => () => {};
const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** Demande l'ouverture de la palette de recherche. */
export const openSearch = () => window.dispatchEvent(new CustomEvent(SEARCH_EVENT));

/**
 * Raccourci affiché, qui suit le clavier : ⌘ K sur Mac, Ctrl K ailleurs (Ctrl K marche partout).
 * Le serveur ne connaît pas le clavier : il rend « Ctrl K », le navigateur corrige après hydratation.
 */
export function useShortcutLabel() {
  return useSyncExternalStore(noSubscription, isApplePlatform, () => false) ? '⌘ K' : 'Ctrl K';
}

/**
 * Bouton de recherche de l'en-tête : un faux champ « Rechercher » avec le raccourci sur ordinateur,
 * une loupe de 44 px sur mobile. Il ne cherche rien lui-même : il demande l'ouverture de la palette.
 */
export function SearchButton() {
  const t = useTranslations('nav');
  const shortcut = useShortcutLabel();
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={t('search')}
      aria-keyshortcuts="Control+K Meta+K"
      onClick={openSearch}
    >
      <Icon name="search" className={styles.icon} />
      <span className={styles.label} aria-hidden="true">
        {t('search')}
      </span>
      <kbd className={styles.shortcut} aria-hidden="true">
        {shortcut}
      </kbd>
    </button>
  );
}
