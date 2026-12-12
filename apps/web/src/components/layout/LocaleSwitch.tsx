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
    // Le nom lu par les lecteurs d'écran commence par le texte visible (WCAG 2.5.3), puis précise l'action.
    <Link href={pathname} locale={other} className={styles.switch} hrefLang={other}>
      <span lang={other}>{t('switchTo')}</span>
      <span className="sr-only"> · {t('switchToLabel')}</span>
    </Link>
  );
}
