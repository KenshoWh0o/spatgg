import { useLocale, useTranslations } from 'next-intl';
import { numbers } from '@/lib/format';
import { TIER_LIMIT, type Tier } from '@/lib/perf';
import styles from './TierMark.module.css';

/**
 * Lettre de tier dans une case du plateau, la forme du logo. Seul le S est en or. L'infobulle dit ce que la lettre veut
 * dire : la place moyenne qu'il faut pour l'avoir.
 */
export function TierMark({ tier, size = 'md', className }: { tier: Tier; size?: 'md' | 'lg'; className?: string }) {
  const t = useTranslations('ui');
  const n = numbers(useLocale());
  const hint = tier === 'D' ? t('tierLast', { limit: n.place(TIER_LIMIT.C) }) : t('tierHint', { tier, limit: n.place(TIER_LIMIT[tier]) });
  return (
    <span className={[styles.mark, styles[size], className].filter(Boolean).join(' ')} data-tier={tier} data-tip={`text:${hint}`}>
      <span className="sr-only">{t('tier', { tier })}</span>
      <span aria-hidden="true">{tier}</span>
    </span>
  );
}
