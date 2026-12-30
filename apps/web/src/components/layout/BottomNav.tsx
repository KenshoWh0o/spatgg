'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import styles from './BottomNav.module.css';
import { Here } from './Here';
import { isActive, TAB_ITEMS } from './nav-items';

/** Barre du bas sur téléphone, à portée du pouce. */
export function BottomNav() {
  const t = useTranslations('nav');
  return (
    <nav aria-label={t('label')} className={styles.nav}>
      <Here>
        {(pathname) =>
          TAB_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={styles.link}
              aria-current={isActive(pathname, item.href) ? 'page' : undefined}
            >
              <Icon name={item.icon} />
              <span>{t(item.key)}</span>
            </Link>
          ))
        }
      </Here>
    </nav>
  );
}
