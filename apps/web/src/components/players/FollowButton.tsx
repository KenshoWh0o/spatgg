'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { toggleFollow, useFollowed } from '@/lib/players/recent';

/** Suit un joueur sur cet appareil : il reste en tête des joueurs, sous chaque champ de recherche. */
export function FollowButton({ name, tag, places }: { name: string; tag: string; places: number[] }) {
  const t = useTranslations('player');
  const followed = useFollowed({ name, tag });
  return (
    <button type="button" className={controls.button} aria-pressed={followed} onClick={() => toggleFollow({ name, tag, places })}>
      <Icon name={followed ? 'check' : 'pin'} small />
      {t(followed ? 'followed' : 'follow')}
    </button>
  );
}
