'use client';

import { useEffect, useState } from 'react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { Drop } from '@/components/ui/Drop';
import { say } from '@/components/ui/Said';
import { useCopy } from '@/components/ui/use-copy';
import { numbers } from '@/lib/format';
import { isFree, useKeys } from '@/lib/keys';
import { sharePage } from '@/lib/share';
import { Resume } from './Starts';
import type { Plan } from './use-plan';
import styles from './Commands.module.css';

/** Le temps de lire « Code copié » sur le bouton (millisecondes). */
const DONE = 2600;
/** Niveau le plus haut du jeu, hors objets du Tacticien. */
export const TOP_LEVEL = 10;

/**
 * Le code du plateau, prêt à coller dans le planificateur du jeu ; au clavier, C le copie, comme sur la fiche d'une
 * compo. Un champion sans code connu l'empêche : on dit lequel, jamais un code partiel.
 */
export function useCode({ code, missing }: Plan['team']) {
  const tc = useTranslations('copy');
  const format = useFormatter();
  const copyCode = useCopy();
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (copied === null) return;
    const timer = window.setTimeout(() => setCopied(null), DONE);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    if (code) return (await copyCode(code)) && setCopied(code);
    if (missing.length) say(tc('missing', { names: format.list(missing, { type: 'conjunction' }), count: missing.length }), true);
  };
  useKeys((event) => {
    if (event.key.toLowerCase() !== 'c' || !isFree(event)) return;
    event.preventDefault();
    void copy();
  });
  return { ready: code !== null, copied: code !== null && copied === code, copy: () => void copy() };
}
export type Code = ReturnType<typeof useCode>;

/**
 * Ce qu'on fait du plateau : lire son niveau et son prix, revenir en arrière, vider, partager, copier le code.
 * Ordinateur : sur la ligne des onglets. `phone` : sous le plateau, toujours là, grisé tant qu'il n'y a rien à en faire.
 */
export function Commands({ plan, code, phone = false }: { plan: Plan; code: Code; phone?: boolean }) {
  const t = useTranslations('planner');
  const tc = useTranslations('copy');
  const tp = useTranslations('player');
  const n = numbers(useLocale());
  const { text, level, gold, canUndo } = plan;

  const share = async () => {
    const how = await sharePage(t('title'));
    if (how !== 'shared') say(tp(how === 'copied' ? 'share.linkDone' : 'share.linkFailed'));
  };
  const size = text ? (
    <p className={styles.size}>
      <strong data-over={level > TOP_LEVEL || undefined}>{t('level', { level })}</strong>
      <span>{t.rich('gold', { gold: n.count(gold), long: (words) => <span className={styles.long}>{words}</span> })}</span>
    </p>
  ) : null;
  const undo = (
    <button type="button" className={`${controls.button} ${controls.square}`} disabled={!canUndo} data-tip={`text:${t('undoHint')}`} onClick={plan.undo}>
      <Icon name="undo" small />
      <span className="sr-only">{t('undo')}</span>
    </button>
  );
  const copy = (
    <button type="button" className={`${controls.button} ${controls.primary} ${styles.copy}`} disabled={!text} data-done={code.copied || undefined} aria-disabled={text && !code.ready ? true : undefined} onClick={code.copy}>
      <Icon name={code.copied ? 'check' : 'copy'} small />
      {code.copied ? tc('copied') : tc('short')}
    </button>
  );

  if (phone) {
    return (
      <div className={styles.phone}>
        {!text && plan.last ? (
          <>
            <Resume plan={plan} />
            {canUndo ? undo : null}
          </>
        ) : (
          <>
            {size ?? <p className={styles.size}>{t('empty')}</p>}
            {undo}
            <Drop
              className={`${controls.button} ${controls.square}`}
              face={
                <>
                  <Icon name="more" small />
                  <span className="sr-only">{t('more')}</span>
                </>
              }
            >
              <button type="button" onClick={share}>
                <Icon name="share" small />
                {tp('share.action')}
              </button>
              <button type="button" onClick={plan.clear}>
                <Icon name="trash" small />
                {t('clear')}
              </button>
            </Drop>
            {copy}
          </>
        )}
      </div>
    );
  }
  if (!text && !canUndo) return null;
  return (
    <div className={styles.wide}>
      {size}
      {undo}
      {text ? (
        <>
          <button type="button" className={`${controls.button} ${controls.square}`} data-tip={`text:${t('clear')}`} onClick={plan.clear}>
            <Icon name="trash" small />
            <span className="sr-only">{t('clear')}</span>
          </button>
          <button type="button" className={`${controls.button} ${controls.square}`} data-tip={`text:${tp('share.action')}`} onClick={share}>
            <Icon name="share" small />
            <span className="sr-only">{tp('share.action')}</span>
          </button>
          {copy}
        </>
      ) : null}
    </div>
  );
}
