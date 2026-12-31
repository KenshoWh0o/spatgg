'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { togglePin, usePins } from '@/lib/pins';

/** Épingle une compo : elle se retrouve sous « Épinglées » dans la méta, sur cet appareil. `knob` : l'icône seule, sur une image. */
export function PinButton({ id, name, knob = false }: { id: string; name: string; knob?: boolean }) {
  const t = useTranslations('metaPage');
  const pinned = usePins().includes(id);
  return (
    <button type="button" className={knob ? controls.knob : controls.button} aria-pressed={pinned} onClick={() => togglePin(id)}>
      <Icon name="pin" small={!knob} solid={pinned} />
      {knob ? <span className="sr-only">{t('pin', { name })}</span> : t(pinned ? 'pinnedOne' : 'pinShort')}
    </button>
  );
}
