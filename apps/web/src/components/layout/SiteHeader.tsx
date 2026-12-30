import { getTranslations } from 'next-intl/server';
import { SearchButton } from '@/components/search/SearchButton';
import { Link } from '@/i18n/navigation';
import { LocaleSwitch } from './LocaleSwitch';
import styles from './SiteHeader.module.css';
import { TopNav } from './TopNav';

/** En-tête collant : logo, navigation sur ordinateur, recherche (joueurs, compos, tout le reste) et langue. */
export async function SiteHeader() {
  const t = await getTranslations('nav');
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} aria-label={t('homeLink')}>
          {/* Logo vectorisé de docs/marque : ses couleurs restent dans le fichier de marque. */}
          <img src="/brand/spatgg-lockup-dark.svg" alt="" className={styles.lockup} />
        </Link>
        <TopNav />
        <div className={styles.end}>
          <SearchButton />
          <span className={styles.locale}>
            <LocaleSwitch />
          </span>
        </div>
      </div>
      <span className={styles.rail} aria-hidden="true" />
    </header>
  );
}
