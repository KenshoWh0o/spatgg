'use client';

import { useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import styles from './BottomNav.module.css';
import { Here } from './Here';
import { activeIndex, keepsPlace, NAV_ITEMS } from './nav-items';

/**
 * Barre du bas au téléphone : une capsule qui flotte sous le pouce. Une lampe éclaire la rubrique ouverte et glisse vers
 * celle qu'on touche, sans attendre que la page arrive.
 */
function Tabs({ pathname }: { pathname: string | null }) {
  const t = useTranslations('nav');
  const open = activeIndex(pathname);
  const [aimed, setAimed] = useState<{ from: string | null; index: number } | null>(null);
  const lit = aimed && aimed.from === pathname ? aimed.index : open;
  return (
    <>
      <span className={styles.lamp} data-lamp="" data-off={lit < 0 || undefined} style={{ '--i': Math.max(lit, 0) } as CSSProperties} aria-hidden="true" />
      {NAV_ITEMS.map((item, index) => (
        <Link
          key={item.key}
          href={item.href}
          scroll={keepsPlace(pathname, item.href) ? false : undefined}
          className={styles.link}
          data-lit={index === lit || undefined}
          aria-current={index === open ? 'page' : undefined}
          onClick={(event) => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey) setAimed({ from: pathname, index });
          }}
        >
          <Icon name={item.icon} solid={index === lit} className={styles.icon} />
          <span>{t(item.key)}</span>
        </Link>
      ))}
    </>
  );
}

export function BottomNav() {
  const t = useTranslations('nav');
  return (
    <div className={styles.dock}>
      <nav aria-label={t('label')} className={styles.bar} data-bar="">
        <Here>{(pathname) => <Tabs pathname={pathname} />}</Here>
      </nav>
    </div>
  );
}
