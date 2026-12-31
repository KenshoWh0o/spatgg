import { getTranslations } from 'next-intl/server';
import { SearchButton } from '@/components/search/SearchButton';
import { Link } from '@/i18n/navigation';
import { HERE } from './here-slot';
import { LocaleSwitch } from './LocaleSwitch';
import styles from './SiteHeader.module.css';
import { TopNav } from './TopNav';

/**
 * En-tête collant : logo, navigation sur ordinateur, recherche (joueurs, compos, tout le reste) et langue. Une fiche qui
 * défile y pose son nom (SheetBar) ; au téléphone, elle prend toute la place, et l'en-tête s'efface tant qu'elle est en
 * haut.
 */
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
        <div id={HERE} className={styles.here} />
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
