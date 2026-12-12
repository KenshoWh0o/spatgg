import { getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/icons/Icon';
import { PageIntro } from '@/components/page/PageIntro';
import { Link } from '@/i18n/navigation';
import styles from './page.module.css';

const TOOLS: { key: 'planner' | 'items' | 'reroll' | 'encounters'; href: string; icon: IconName }[] = [
  { key: 'planner', href: '/tools/planner', icon: 'planner' },
  { key: 'items', href: '/tools/items', icon: 'items' },
  { key: 'reroll', href: '/tools/reroll', icon: 'reroll' },
  { key: 'encounters', href: '/tools/encounters', icon: 'encounters' },
];

/**
 * Accueil, version phase 1 : la recherche de joueur est visible mais désactivée (elle arrive avec les
 * profils, phase 3), les top compos sont masquées (phase 2). La carte « dernier patch » arrivera avec
 * l'import des données du set. Aucune donnée d'exemple.
 */
export default async function HomePage() {
  const t = await getTranslations('home');
  return (
    <>
      <PageIntro title={t('title')} intro={t('intro')} size="hero" />

      <div role="search" className={styles.search} aria-describedby="search-soon">
        <label htmlFor="riot-id" className="sr-only">
          {t('searchLabel')}
        </label>
        <input id="riot-id" className={styles.input} placeholder={t('searchPlaceholder')} disabled />
        <button type="button" className={styles.region} aria-label={t('regionLabel')} disabled>
          EUW
        </button>
        <button type="button" className={styles.go} aria-label={t('searchButton')} disabled>
          <Icon name="search" />
        </button>
      </div>
      <p id="search-soon" className={styles.soon}>
        {t('searchSoon')}
      </p>

      <section className={styles.section} aria-labelledby="tools-title">
        <h2 id="tools-title" className={styles.heading}>
          {t('toolsTitle')}
        </h2>
        <ul className={styles.tools}>
          {TOOLS.map((tool) => (
            <li key={tool.key}>
              <Link href={tool.href} className={styles.tool}>
                <span className={styles.toolIcon}>
                  <Icon name={tool.icon} />
                </span>
                <span className={styles.toolTitle}>{t(`tools.${tool.key}.title`)}</span>
                <span className={styles.toolText}>{t(`tools.${tool.key}.text`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
