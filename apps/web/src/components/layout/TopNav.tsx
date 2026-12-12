'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { TOP_ITEMS, isActive } from './nav-items';
import styles from './TopNav.module.css';

/** Barre de navigation horizontale, visible seulement sur ordinateur. */
export function TopNav() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  return (
    <nav aria-label={t('label')} className={styles.nav}>
      {TOP_ITEMS.map((item) => {
        const active = isActive(pathname, item.match);
        return (
          <Link
            key={item.key}
            href={item.href}
            className={styles.link}
            aria-current={active ? 'page' : undefined}
          >
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}
