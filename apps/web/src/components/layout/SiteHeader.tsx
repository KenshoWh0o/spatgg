import { getTranslations } from 'next-intl/server';
import { SearchButton } from '@/components/search/SearchButton';
import { Link } from '@/i18n/navigation';
import { TopNav } from './TopNav';
import styles from './SiteHeader.module.css';

/**
 * En-tête collant en verre : logo (retour à l'accueil), navigation sur ordinateur et recherche.
 * Sur mobile, la navigation est dans la barre du bas ; l'en-tête garde le logo et la loupe.
 */
export async function SiteHeader() {
  const t = await getTranslations('nav');
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} aria-label={t('homeLink')}>
          {/* Logo vectorisé de docs/marque : les couleurs du dégradé restent dans le fichier de marque. */}
          <img src="/brand/spatgg-lockup-dark.svg" alt="" className={styles.lockup} />
        </Link>
        <TopNav />
        <div className={styles.end}>
          <SearchButton />
        </div>
      </div>
    </header>
  );
}
