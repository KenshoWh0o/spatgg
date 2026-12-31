'use client';

import { useEffect, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { useCopy } from '@/components/ui/use-copy';
import styles from './CopyCode.module.css';

/** Le temps de voir que c'est fait (millisecondes). */
const DONE = 2600;

/**
 * « Copier le code d'équipe » : le code se colle dans le planificateur du jeu. Sans code (un champion n'en a pas de
 * connu), le bouton reste visible, désactivé, et nomme les champions en cause : jamais de code partiel.
 */
export function CopyCode({
  code,
  missing = [],
  primary = false,
  short = false,
}: {
  code: string | null;
  missing?: string[];
  primary?: boolean;
  /** « Copier le code », là où la place manque. */
  short?: boolean;
}) {
  const t = useTranslations('copy');
  const format = useFormatter();
  const copy = useCopy();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), DONE);
    return () => window.clearTimeout(timer);
  }, [done]);
  const reason = code || !missing.length ? null : t('missing', { names: format.list(missing, { type: 'conjunction' }), count: missing.length });

  return (
    <span className={styles.copy}>
      <button
        type="button"
        className={`${controls.button} ${primary ? controls.primary : ''}`}
        aria-disabled={code ? undefined : true}
        onClick={async () => {
          if (code) setDone(await copy(code));
        }}
      >
        <Icon name={done ? 'check' : 'copy'} small />
        {t(short ? 'short' : 'label')}
      </button>
      {reason ? <span className={styles.reason}>{reason}</span> : null}
    </span>
  );
}
