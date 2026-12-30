'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { writeClipboard } from '@/lib/clipboard';
import styles from './CopyCode.module.css';

type State = 'idle' | 'done' | 'failed';
/** Durée d'affichage du résultat, en millisecondes. */
const SHOWN = 3200;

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
  const [state, setState] = useState<State>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = async () => {
    if (!code) return;
    setState((await writeClipboard(code)) ? 'done' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), SHOWN);
  };
  const reason = code || !missing.length ? null : t('missing', { names: format.list(missing, { type: 'conjunction' }), count: missing.length });

  return (
    <span className={styles.copy}>
      <button
        type="button"
        className={`${controls.button} ${primary ? controls.primary : ''}`}
        aria-disabled={code ? undefined : true}
        onClick={onClick}
      >
        <Icon name={state === 'done' ? 'check' : 'copy'} small />
        {t(short ? 'short' : 'label')}
      </button>
      {reason ? <span className={styles.reason}>{reason}</span> : null}
      <span role="status" className={styles.status} data-shown={state === 'idle' ? undefined : true}>
        {state === 'idle' ? null : t(state)}
      </span>
    </span>
  );
}
