'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import styles from './CopyCode.module.css';

type State = 'idle' | 'done' | 'failed' | 'unavailable';

/** Durée d'affichage de « Code copié », en millisecondes. */
const SHOWN = 2000;

/**
 * Écrit dans le presse-papiers. Si l'API est refusée (page intégrée, ancien navigateur), essaie l'ancienne
 * commande « copy » sur un champ caché, puis rend le focus au bouton.
 */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const focused = document.activeElement as HTMLElement | null;
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      area.remove();
      focused?.focus();
    }
  }
}

/**
 * Bouton « Copier le code d'équipe » : le code se colle dans le planificateur du jeu.
 * `icon` : bouton rond (lignes de la page Méta) ; `full` : bouton avec son texte (fiche compo).
 * Sans code (un champion n'a pas de code connu), le bouton reste visible mais désactivé (aria-disabled,
 * pour garder la raison lisible au survol et au clavier) : on ne produit jamais un code partiel.
 * La région role="status" annonce le résultat et l'affiche dans une petite bulle.
 */
export function CopyCode({ code, variant = 'icon' }: { code: string | null; variant?: 'icon' | 'full' }) {
  const t = useTranslations('copy');
  const [state, setState] = useState<State>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = (next: State) => {
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), SHOWN);
  };

  const onClick = async () => {
    if (!code) return show('unavailable');
    show((await writeClipboard(code)) ? 'done' : 'failed');
  };

  const label = t('label');
  return (
    <span className={`${styles.copy} ${variant === 'full' ? styles.full : styles.icon}`}>
      <button
        type="button"
        className={styles.button}
        aria-label={variant === 'icon' ? label : undefined}
        aria-disabled={code ? undefined : true}
        title={code ? (variant === 'icon' ? label : undefined) : t('unavailableHint')}
        onClick={onClick}
      >
        <Icon name={state === 'done' ? 'check' : 'copy'} className={styles.glyph} />
        {variant === 'full' ? <span>{code ? label : t('unavailable')}</span> : null}
      </button>
      <span role="status" className={styles.status}>
        {state === 'idle' ? null : t(state)}
      </span>
    </span>
  );
}
