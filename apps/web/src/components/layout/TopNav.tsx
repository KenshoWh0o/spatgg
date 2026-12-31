'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Here } from './Here';
import { isActive, keepsPlace, NAV_ITEMS } from './nav-items';
import styles from './TopNav.module.css';

/** Navigation horizontale, sur ordinateur seulement (le téléphone a sa barre en bas). */
export function TopNav() {
  const t = useTranslations('nav');
  return (
    <nav aria-label={t('label')} className={styles.nav}>
      <Here>
        {(pathname) =>
          NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              scroll={keepsPlace(pathname, item.href) ? false : undefined}
              className={styles.link}
              aria-current={isActive(pathname, item.root ?? item.href) ? 'page' : undefined}
            >
              {t(item.key)}
            </Link>
          ))
        }
      </Here>
    </nav>
  );
}
