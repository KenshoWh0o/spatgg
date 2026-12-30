import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import styles from './Beyond.module.css';

/** Le filtre choisi ne contient rien de ce qu'on tape : la liste montre ce qui correspond ailleurs (findRows). */
export function Beyond() {
  const t = useTranslations('ui');
  return (
    <p className={styles.beyond} role="status">
      <Icon name="info" small />
      {t('beyond')}
    </p>
  );
}
