'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { sharePage } from '@/lib/share';

/** Durée d'affichage du résultat, en millisecondes. */
const SHOWN = 2600;

/** Partager une page : le menu du téléphone s'il existe, sinon le lien copié ; et son image, si elle en a une. */
export function ShareButtons({ title, card, file, label }: { title: string; card?: string; file?: string; label?: string }) {
  const t = useTranslations('player.share');
  const [state, setState] = useState<'idle' | 'linkDone' | 'linkFailed'>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const share = async () => {
    const how = await sharePage(title);
    if (how === 'shared') return;
    setState(how === 'copied' ? 'linkDone' : 'linkFailed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), SHOWN);
  };

  return (
    <>
      <button type="button" className={controls.button} onClick={share}>
        <Icon name={state === 'linkDone' ? 'check' : 'share'} small />
        <span aria-live="polite">{state === 'idle' ? t('action') : t(state)}</span>
      </button>
      {card ? (
        <a className={controls.button} href={card} download={file}>
          <Icon name="download" small />
          {label ?? t('card')}
        </a>
      ) : null}
    </>
  );
}
