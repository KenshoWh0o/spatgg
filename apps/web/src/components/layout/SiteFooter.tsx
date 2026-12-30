import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { LocaleSwitch } from './LocaleSwitch';
import { NAV_ITEMS } from './nav-items';
import styles from './SiteFooter.module.css';

/** Pied de page : toutes les pages, la provenance des données et la mention légale obligatoire de Riot. */
export async function SiteFooter() {
  const t = await getTranslations('footer');
  const nav = await getTranslations('nav');
  const locale = await getLocale();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav aria-label={t('navLabel')} className={styles.links}>
          {NAV_ITEMS.map((item) => (
            <Link key={item.key} href={item.href}>
              {nav(item.key)}
            </Link>
          ))}
          <Link href="/about">{t('about')}</Link>
          <LocaleSwitch />
        </nav>
        <p className={styles.legal} lang="en">
          {t('legal')}
        </p>
        {locale !== 'en' && t('legalTranslation') ? <p className={styles.legal}>{t('legalTranslation')}</p> : null}
      </div>
    </footer>
  );
}
