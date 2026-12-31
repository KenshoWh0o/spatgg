'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { say } from '@/components/ui/Said';
import { useCopy } from '@/components/ui/use-copy';
import type { BoardView } from '@/lib/comp-sheet';
import { isFree, useKeys } from '@/lib/keys';
import styles from './Sheet.module.css';

/** Le temps de lire « Code copié » sur le bouton (millisecondes). */
const DONE = 2600;

type SheetState = {
  boards: BoardView[];
  /** Le plateau affiché : celui dont on copie le code. */
  board: BoardView;
  /** Celui qu'on regardait avant de changer de niveau. */
  before?: BoardView;
  show: (level: number) => void;
  copy: () => void;
  copied: boolean;
};
const Context = createContext<SheetState | null>(null);

export function useSheet(): SheetState {
  const sheet = useContext(Context);
  if (!sheet) throw new Error('useSheet demande un Sheet');
  return sheet;
}

/**
 * Ce que toute la fiche partage : le niveau affiché. Le plateau, la montée et le code copié suivent le même. `missing` :
 * les champions sans code connu, à nommer quand un plateau n'en a pas. Au clavier, C copie.
 */
export function Sheet({ boards, main, missing, children }: { boards: BoardView[]; main: number; missing: string[]; children: ReactNode }) {
  const t = useTranslations('comp');
  const tc = useTranslations('copy');
  const format = useFormatter();
  const copyCode = useCopy();
  const [{ at, from }, setAt] = useState<{ at: number; from?: number }>({ at: main });
  const [copied, setCopied] = useState<number | null>(null);
  const board = boards[at];

  useEffect(() => {
    if (copied === null) return;
    const timer = window.setTimeout(() => setCopied(null), DONE);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const show = (level: number) => {
    const next = boards.findIndex((b) => b.level === level);
    if (next >= 0 && next !== at) setAt({ at: next, from: at });
  };
  const copy = async () => {
    const { code, level } = board;
    if (!code) return say(tc('missing', { names: format.list(missing, { type: 'conjunction' }), count: missing.length }));
    if (await copyCode(code, t('copied', { level }))) setCopied(level);
  };

  useKeys((event) => {
    if (event.key.toLowerCase() !== 'c' || !isFree(event)) return;
    event.preventDefault();
    void copy();
  });

  return <Context value={{ boards, board, before: from === undefined ? undefined : boards[from], show, copy: () => void copy(), copied: copied === board.level }}>{children}</Context>;
}

/**
 * Le bouton qui copie le code du plateau affiché, et le dit. Il y en a un par endroit (en haut, sous le plateau, dans
 * l'en-tête), jamais deux à l'écran. `main` : celui de la page, que l'en-tête relaie quand il a défilé.
 */
export function SheetCopy({ main = false, className }: { main?: boolean; className?: string }) {
  const t = useTranslations('comp');
  const { board, copy, copied } = useSheet();
  return (
    <button
      type="button"
      className={[controls.button, controls.primary, styles.copy, className].filter(Boolean).join(' ')}
      aria-disabled={board.code ? undefined : true}
      data-done={copied || undefined}
      data-main-action={main ? '' : undefined}
      onClick={copy}
    >
      <Icon name={copied ? 'check' : 'copy'} small />
      <span>
        {copied
          ? t('copyDone')
          : t.rich('copyLevel', {
              level: board.level,
              more: (text) => <span className={styles.more}>{text}</span>,
              at: (text) => <span className={styles.at}>{text}</span>,
            })}
      </span>
    </button>
  );
}
