'use client';

import { Icon } from '@/components/icons/Icon';
import { openSearch, useShortcutLabel } from './SearchButton';
import styles from './HomeSearch.module.css';

/**
 * Grand champ de recherche de l'accueil. Comme le bouton de l'en-tête, c'est un bouton qui a l'air d'un champ :
 * il ouvre la palette de recherche, où l'on tape. Son nom accessible est le texte visible (WCAG 2.5.3).
 */
export function HomeSearch({ label }: { label: string }) {
  const shortcut = useShortcutLabel();
  return (
    <button type="button" className={styles.field} aria-keyshortcuts="Control+K Meta+K" onClick={openSearch}>
      <Icon name="search" className={styles.icon} />
      <span className={styles.label}>{label}</span>
      <kbd className={styles.shortcut} aria-hidden="true">
        {shortcut}
      </kbd>
    </button>
  );
}
