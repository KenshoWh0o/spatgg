'use client';

import { useId, useState, type ReactNode } from 'react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { Link } from '@/i18n/navigation';
import type { MatchView } from '@/lib/players/match';
import { MatchDetail } from './MatchDetail';
import styles from './MatchRow.module.css';

type Load = { status: 'idle' | 'loading' | 'failed' } | { status: 'ready'; view: MatchView };

/**
 * Une partie sur une ligne. Un clic n'importe où dessus déplie les huit plateaux ; un clic avec Ctrl, ou sans JavaScript,
 * ouvre la page de la partie. Le survol prépare déjà la réponse. `children` : la place, la compo, le plateau, les traits.
 */
export function MatchRow({ id, href, player, place, children }: { id: string; href: string; player: string; place: number; children: ReactNode }) {
  const t = useTranslations('player');
  const tm = useTranslations('match');
  const locale = useLocale();
  const format = useFormatter();
  const panel = useId();
  const [open, setOpen] = useState(false);
  const [load, setLoad] = useState<Load>({ status: 'idle' });

  const prepare = () => {
    if (load.status !== 'idle' && load.status !== 'failed') return;
    setLoad({ status: 'loading' });
    fetch(`/api/players/match/${encodeURIComponent(id)}?player=${encodeURIComponent(player)}&locale=${locale}`)
      .then((r) => (r.ok ? (r.json() as Promise<MatchView>) : Promise.reject(new Error(String(r.status)))))
      .then(
        (view) => setLoad({ status: 'ready', view }),
        () => setLoad({ status: 'failed' }),
      );
  };
  const toggle = () => {
    if (!open) prepare();
    setOpen(!open);
  };

  return (
    <li className={styles.row} data-game={place} data-open={open || undefined}>
      {/* `data-acts` : un appui court sur un portrait déplie la partie ; l'appui long montre sa bulle. */}
      <div
        className={styles.line}
        data-acts=""
        onPointerEnter={(event) => event.pointerType === 'mouse' && load.status === 'idle' && prepare()}
        onClick={(event) => {
          if (!(event.target as Element).closest('a')) toggle();
        }}
      >
        {children}
        <Link
          href={href}
          prefetch={false}
          role="button"
          aria-expanded={open}
          aria-controls={panel}
          className={styles.toggle}
          onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            toggle();
          }}
          onKeyDown={(event) => {
            if (event.key !== ' ') return;
            event.preventDefault();
            toggle();
          }}
        >
          <Icon name="down" small />
          <span className="sr-only">{t(open ? 'closeGame' : 'openGame')}</span>
        </Link>
      </div>
      <div id={panel} className={styles.panel} hidden={!open}>
        {load.status === 'ready' ? (
          <>
            <p className={styles.when}>
              {tm('when', {
                date: format.dateTime(new Date(load.view.at), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
                minutes: Math.round(load.view.seconds / 60),
              })}
            </p>
            <MatchDetail view={load.view} />
          </>
        ) : (
          <p role="status">{load.status === 'failed' ? tm('failed') : tm('loading')}</p>
        )}
        <Link href={href} prefetch={false} className={styles.full}>
          {tm('full')}
        </Link>
      </div>
    </li>
  );
}
