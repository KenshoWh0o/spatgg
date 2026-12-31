import { useTranslations } from 'next-intl';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';

const TABS = [
  { key: 'champions', href: '/stats' },
  { key: 'items', href: '/stats/items' },
  { key: 'traits', href: '/stats/traits' },
  { key: 'augments', href: '/stats/augments' },
] as const;
export type StatsKey = (typeof TABS)[number]['key'];

/** Les quatre rubriques des statistiques. Au téléphone, un rail sur toute la largeur. */
export function StatsTabs({ current }: { current: StatsKey }) {
  const t = useTranslations('statsPage');
  return (
    <nav aria-label={t('navLabel')} className={controls.segments}>
      {TABS.map(({ key, href }) => (
        <Link key={key} href={href} className={controls.segment} aria-current={key === current ? 'page' : undefined}>
          {t(`pages.${key}`)}
        </Link>
      ))}
    </nav>
  );
}
