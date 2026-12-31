import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { TOOLS, type ToolKey } from '@/lib/tools';
import styles from './ToolTabs.module.css';

/** Les cinq outils. Au téléphone, une icône au-dessus de chaque mot : les cinq tiennent sans glisser. */
export function ToolTabs({ current }: { current: ToolKey }) {
  const t = useTranslations('tools');
  return (
    <nav aria-label={t('navLabel')} className={controls.segments}>
      {TOOLS.map(({ key, href, icon }) => (
        <Link key={key} href={href} className={`${controls.segment} ${styles.tab}`} aria-current={key === current ? 'page' : undefined}>
          <Icon name={icon} className={styles.icon} />
          {t(`${key}.name`)}
        </Link>
      ))}
    </nav>
  );
}
