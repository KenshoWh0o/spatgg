import { getLocale, getTranslations } from 'next-intl/server';
import { LocaleSwitch } from './LocaleSwitch';
import styles from './SiteFooter.module.css';

/** Pied de page : changement de langue et mention légale obligatoire de Riot (texte officiel en anglais). */
export async function SiteFooter() {
  const t = await getTranslations('footer');
  const locale = await getLocale();
  return (
    <footer className={styles.footer}>
      <LocaleSwitch />
      <p className={styles.legal} lang="en">
        {t('legal')}
      </p>
      {locale !== 'en' && t('legalTranslation') ? (
        <p className={styles.legal}>{t('legalTranslation')}</p>
      ) : null}
    </footer>
  );
}
