'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { useRouter } from '@/i18n/navigation';
import type { RiotId } from '@/lib/players/address';
import { askRefresh, type RefreshResult } from '@/lib/players/ask';
import styles from './RefreshButton.module.css';

/** « Mettre à jour » : demande à Riot les parties qui manquent, dit ce qui s'est passé, puis relit la page. */
export function RefreshButton({ name, tag }: RiotId) {
  const t = useTranslations('player.refresh');
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [reading, read] = useTransition();
  const [result, setResult] = useState<RefreshResult | null>(null);
  const busy = asking || reading;

  const onClick = async () => {
    if (busy) return;
    setAsking(true);
    setResult(null);
    const answer = await askRefresh({ name, tag });
    setAsking(false);
    setResult(answer);
    if (answer.status === 'ok') read(() => router.refresh());
  };

  const message = () => {
    if (!result) return null;
    if (result.status === 'busy') return t('wait', { seconds: Math.ceil(result.wait / 1000) });
    if (result.status !== 'ok') return t(result.status);
    if (result.left > 0) return t('more', { count: result.added, left: result.left });
    return result.added > 0 ? t('added', { count: result.added }) : t('upToDate');
  };

  return (
    <span className={styles.refresh}>
      <button type="button" className={`${controls.button} ${controls.primary}`} aria-disabled={busy || undefined} onClick={onClick}>
        <span className={styles.icon} data-turning={busy || undefined}>
          <Icon name="refresh" small />
        </span>
        {busy ? t('busy') : t('action')}
      </button>
      <span role="status" className={styles.status}>
        {message()}
      </span>
    </span>
  );
}
