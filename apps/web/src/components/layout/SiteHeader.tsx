import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { TopNav } from './TopNav';
import styles from './SiteHeader.module.css';

/** En-tête : logo (retour à l'accueil) sur mobile, logo + navigation sur ordinateur. */
export async function SiteHeader() {
  const t = await getTranslations('nav');
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label={t('homeLink')}>
        {/* Logo vectorisé de docs/marque : les couleurs du dégradé restent dans le fichier de marque. */}
        <img src="/brand/spatgg-lockup-dark.svg" alt="" className={styles.lockup} />
      </Link>
      <TopNav />
    </header>
  );
}
