'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Link, usePathname } from '@/i18n/navigation';
import { TAB_ITEMS, isActive } from './nav-items';
import styles from './BottomNav.module.css';

type Props = {
  /**
   * Aperçu pour la page /dev/charte : la barre s'affiche dans le flux de la page, à toutes les largeurs,
   * avec « Méta » mis en avant (visuellement seulement : ce n'est pas la page en cours).
   */
  preview?: boolean;
};

/** Barre flottante en verre, en bas de l'écran sur mobile (composant NavBar de la charte). */
export function BottomNav({ preview = false }: Props) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  return (
    <nav
      aria-label={preview ? t('previewLabel') : t('label')}
      className={preview ? `${styles.nav} ${styles.preview}` : styles.nav}
    >
      {TAB_ITEMS.map((item) => {
        const active = !preview && isActive(pathname, item.match);
        const highlighted = preview && item.key === 'meta';
        return (
          <Link
            key={item.key}
            href={item.href}
            className={highlighted ? `${styles.link} ${styles.current}` : styles.link}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} />
            <span>{t(item.key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
