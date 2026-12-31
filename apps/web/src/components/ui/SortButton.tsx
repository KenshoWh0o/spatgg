import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import styles from './SortButton.module.css';

/**
 * Le titre d'une colonne qui se trie. La flèche dit le sens : le meilleur en haut, ou en bas après un second clic
 * (`flip`). `cell` : dans un vrai tableau, c'est la cellule qui annonce le tri (aria-sort), pas le bouton.
 */
export function SortButton({
  on,
  flip = false,
  hint,
  cell = false,
  onClick,
  className,
  children,
}: {
  on: boolean;
  flip?: boolean;
  hint?: string;
  cell?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslations('ui');
  return (
    <button
      type="button"
      className={className ? `${styles.sort} ${className}` : styles.sort}
      aria-pressed={cell ? undefined : on}
      data-on={on || undefined}
      data-flip={(on && flip) || undefined}
      data-tip={hint ? `text:${hint}` : undefined}
      onClick={onClick}
    >
      <span className="sr-only">{t('sortBy')} </span>
      {children}
    </button>
  );
}
