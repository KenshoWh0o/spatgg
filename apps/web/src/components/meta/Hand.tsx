'use client';

import { startTransition, useEffect, type Ref } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import type { HaveData } from '@/lib/have';
import type { Hand } from './use-hand';
import styles from './Hand.module.css';

export const HAND_PANEL = 'mes-objets';

/** Le bouton « Mes objets » : il ouvre et ferme le panneau, et dit combien de choses on a en main. */
export function HandButton({ count, open, onClick, className, ref }: { count: number; open: boolean; onClick: () => void; className: string; ref: Ref<HTMLButtonElement> }) {
  const t = useTranslations('metaPage.hand');
  return (
    <button
      ref={ref}
      type="button"
      className={`${controls.button} ${styles.button} ${className}`}
      aria-expanded={open}
      aria-controls={open ? HAND_PANEL : undefined}
      data-on={open || count > 0 || undefined}
      onClick={onClick}
    >
      <Icon name="bag" small />
      {t('title')}
      {count ? (
        <>
          <span className={styles.count} aria-hidden="true">
            {count}
          </span>
          <span className="sr-only">{t('held', { count })}</span>
        </>
      ) : null}
    </button>
  );
}

/**
 * Suit l'adresse. Seul dans son coin, sous Suspense : le reste de la page n'attend pas qu'elle soit connue. Sans
 * startTransition, React garde pour la fin ce qu'un effet demande pendant l'hydratation, et le panneau arrive en retard.
 */
export function HandAddress({ data, onRead }: { data: HaveData | null; onRead: Hand['read'] }) {
  const params = useSearchParams();
  useEffect(() => startTransition(() => onRead(params, data)), [params, data, onRead]);
  return null;
}
