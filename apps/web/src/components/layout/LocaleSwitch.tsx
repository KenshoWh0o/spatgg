'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import styles from './LocaleSwitch.module.css';

/** Lien vers la même page dans l'autre langue. */
export function LocaleSwitch() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === 'fr' ? 'en' : 'fr';
  return (
    <Link href={pathname} locale={other} className={styles.switch} aria-label={t('switchToLabel')} hrefLang={other}>
      {t('switchTo')}
    </Link>
  );
}
