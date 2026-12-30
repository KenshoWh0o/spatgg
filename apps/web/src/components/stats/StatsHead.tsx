import { getFormatter, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { stats } from '@/lib/comps';
import { game } from '@/lib/game';
import { numbers, span } from '@/lib/format';
import styles from './StatsHead.module.css';

const PAGES = [
  { key: 'champions', href: '/stats' },
  { key: 'items', href: '/stats/items' },
  { key: 'traits', href: '/stats/traits' },
  { key: 'augments', href: '/stats/augments' },
] as const;
export type StatsPageKey = (typeof PAGES)[number]['key'];

/** En-tête des quatre rubriques de statistiques : leurs noms sur une ligne, celle qu'on lit en pleine lumière. */
export async function StatsHead({ current, locale }: { current: StatsPageKey; locale: string }) {
  const t = await getTranslations('statsPage');
  const tm = await getTranslations('metaPage');
  const format = await getFormatter();
  const { meta } = stats;
  const dates = span(format, meta.from, meta.to);
  return (
    <header className={styles.head}>
      <nav aria-label={t('navLabel')}>
        <ul className={styles.words}>
          {PAGES.map(({ key, href }) => (
            <li key={key}>
              {key === current ? (
                <Link href={href} aria-current="page">
                  <h1>{t(`pages.${key}`)}</h1>
                </Link>
              ) : (
                <Link href={href}>{t(`pages.${key}`)}</Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <p>
        {current === 'augments'
          ? t('augmentsScope', { count: game.augments.filter((a) => !a.upcoming).length, patch: game.meta.patch })
          : `${t('patch', { patch: meta.patch })} ${tm('scope', { games: numbers(locale).count(meta.games), dates })}`}
      </p>
    </header>
  );
}
