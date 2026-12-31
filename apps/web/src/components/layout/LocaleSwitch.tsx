'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { getPathname, usePathname } from '@/i18n/navigation';
import { Here } from './Here';
import styles from './LocaleSwitch.module.css';

function To({ href }: { href: string }) {
  const t = useTranslations('nav');
  const other = useLocale() === 'fr' ? 'en' : 'fr';
  return (
    // Un vrai chargement de page. Sans lui, le navigateur garde ce qu'il a appris des adresses /en/… et prend ensuite
    // /meta pour une langue ; et le lien de next-intl mènerait à /fr/…, que le serveur devrait corriger.
    // Le nom lu par les lecteurs d'écran commence par le texte visible (WCAG 2.5.3), puis précise l'action.
    <a href={getPathname({ href, locale: other })} className={styles.switch} hrefLang={other}>
      <span lang={other}>{t('switchTo')}</span>
      <span className="sr-only">, {t('switchToLabel')}</span>
    </a>
  );
}

/** Tout l'état d'un outil est dans l'adresse : le lien l'emporte avec lui. */
function Exact() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return <To href={query ? `${pathname}?${query}` : pathname} />;
}

/** Lien vers la même page, réglée pareil, dans l'autre langue. */
export function LocaleSwitch() {
  return (
    // Les réglages ne sont connus que dans le navigateur ; en attendant, le lien mène au moins à la même page.
    <Suspense fallback={<Here>{(pathname) => <To href={pathname ?? '/'} />}</Here>}>
      <Exact />
    </Suspense>
  );
}
