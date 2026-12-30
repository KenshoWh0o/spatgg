'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { clearDevice, readDevice, type DeviceData as Kept } from '@/lib/device';
import styles from './DeviceData.module.css';

const NOTHING: Kept = { players: 0, pins: 0, choices: 0 };
let known = NOTHING;

function read(): Kept {
  let next = NOTHING;
  try {
    next = readDevice(window.localStorage);
  } catch {
    // Stockage refusé : rien n'est gardé.
  }
  if (next.players !== known.players || next.pins !== known.pins || next.choices !== known.choices) known = next;
  return known;
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
};

/** Ce que ce navigateur garde du site, et de quoi l'effacer. */
export function DeviceData() {
  const t = useTranslations('aboutPage');
  const kept = useSyncExternalStore(subscribe, read, () => null);
  const some = kept && kept.players + kept.pins + kept.choices > 0;
  const clear = () => {
    try {
      clearDevice(window.localStorage);
    } catch {
      // Stockage refusé : rien à effacer.
    }
    // Le navigateur ne prévient que les autres onglets ; celui-ci se met à jour lui aussi.
    window.dispatchEvent(new Event('storage'));
  };
  return (
    <div className={styles.kept}>
      <p role="status">{kept ? (some ? t('deviceKept', kept) : t('deviceEmpty')) : t('deviceReading')}</p>
      {some ? (
        <button type="button" className={controls.button} onClick={clear}>
          <Icon name="trash" small />
          {t('deviceClear')}
        </button>
      ) : null}
    </div>
  );
}
