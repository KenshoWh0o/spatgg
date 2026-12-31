'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import styles from './SearchButton.module.css';

/** Nom de l'événement qui ouvre la palette de recherche (écouté par CommandPalette) ; `detail` : ce qui est déjà tapé. */
export const SEARCH_EVENT = 'spatgg:search';
/** Envoyé d'abord : une page qui a son propre champ (Méta, au téléphone) le prend à son compte avec `preventDefault`. */
export const PAGE_SEARCH_EVENT = 'spatgg:search-here';

const noSubscription = () => () => {};
const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** Ouvre la palette de recherche de tout le site. */
export const openPalette = (query = '') => window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: query }));

/** La loupe : le champ de la page si elle en a un ici, sinon la palette. */
export const openSearch = () => {
  if (window.dispatchEvent(new CustomEvent(PAGE_SEARCH_EVENT, { cancelable: true }))) openPalette();
};

/**
 * Raccourci affiché, qui suit le clavier : ⌘ K sur Mac, Ctrl K ailleurs (Ctrl K marche partout).
 * Le serveur ne connaît pas le clavier : il rend « Ctrl K », le navigateur corrige après hydratation.
 */
export function useShortcutLabel() {
  return useSyncExternalStore(noSubscription, isApplePlatform, () => false) ? '⌘ K' : 'Ctrl K';
}

/** Recherche de l'en-tête : le mot et le raccourci sur ordinateur, une loupe dans un rond de 40 px au téléphone. */
export function SearchButton() {
  const t = useTranslations('nav');
  const shortcut = useShortcutLabel();
  return (
    <button
      type="button"
      className={styles.button}
      aria-keyshortcuts="Control+K Meta+K"
      onClick={openSearch}
    >
      <Icon name="search" small />
      <span className={styles.label}>{t('search')}</span>
      <kbd className={styles.shortcut} aria-hidden="true">
        {shortcut}
      </kbd>
    </button>
  );
}
