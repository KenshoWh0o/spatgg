'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import styles from './CopyCode.module.css';

type State = 'idle' | 'done' | 'failed' | 'unavailable';

/** Durée d'affichage de « Code copié », en millisecondes ; une phrase d'explication reste plus longtemps. */
const SHOWN = 2000;
const SHOWN_LONG = 5000;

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
 * Sans code (un champion n'a pas de code connu), le bouton reste visible mais désactivé (aria-disabled) et
 * dit pourquoi en nommant les champions de `missing` : au survol et dans la bulle au clic (`icon`), en
 * clair sous le bouton (`full`). On ne produit jamais un code partiel.
 * La région role="status" annonce le résultat et l'affiche dans une petite bulle.
 */
export function CopyCode({
  code,
  missing = [],
  variant = 'icon',
}: {
  code: string | null;
  /** Noms des champions sans code du jeu (missingCodeNames), dans l'ordre affiché. */
  missing?: string[];
  variant?: 'icon' | 'full';
}) {
  const t = useTranslations('copy');
  const format = useFormatter();
  const reasonId = useId();
  const [state, setState] = useState<State>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const names = missing.length ? { names: format.list(missing, { type: 'conjunction' }), count: missing.length } : null;
  /** Raison complète, « Code indisponible : … », pour l'infobulle et la bulle des lignes. */
  const hint = names ? t('missingHint', names) : t('unavailableHint');
  /** Raison seule, écrite sous le bouton de la fiche (qui dit déjà « Code indisponible »). */
  const reason = names ? t('missing', names) : t('unknown');

  const show = (next: State) => {
    setState(next);
    window.clearTimeout(timer.current);
    const long = next === 'unavailable' && variant === 'icon';
    timer.current = window.setTimeout(() => setState('idle'), long ? SHOWN_LONG : SHOWN);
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
        aria-describedby={!code && variant === 'full' ? reasonId : undefined}
        title={code ? (variant === 'icon' ? label : undefined) : variant === 'icon' ? hint : undefined}
        onClick={onClick}
      >
        <Icon name={state === 'done' ? 'check' : 'copy'} className={styles.glyph} />
        {variant === 'full' ? <span>{code ? label : t('unavailable')}</span> : null}
      </button>
      {!code && variant === 'full' ? (
        <span id={reasonId} className={styles.reason}>
          {reason}
        </span>
      ) : null}
      <span role="status" className={styles.status}>
        {state === 'idle' ? null : state === 'unavailable' && variant === 'icon' ? hint : t(state)}
      </span>
    </span>
  );
}
