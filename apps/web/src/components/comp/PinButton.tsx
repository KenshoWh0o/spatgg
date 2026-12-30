'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { togglePin, usePins } from '@/lib/pins';

/** Épingle une compo : elle se retrouve sous « Épinglées » dans la méta, sur cet appareil. */
export function PinButton({ id, name }: { id: string; name: string }) {
  const t = useTranslations('metaPage');
  const pinned = usePins().includes(id);
  return (
    <button type="button" className={controls.button} aria-pressed={pinned} onClick={() => togglePin(id)}>
      <Icon name={pinned ? 'check' : 'pin'} small />
      {pinned ? t('pinnedOne') : t('pinShort')}
      <span className="sr-only"> : {name}</span>
    </button>
  );
}
