'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { useRouter } from '@/i18n/navigation';
import type { RiotId } from '@/lib/players/address';
import { askRefresh, type RefreshResult } from '@/lib/players/ask';
import styles from './UnknownPlayer.module.css';

/** Cherche ce joueur chez Riot dès l'ouverture de la page ; s'il a des parties, la page devient son profil. */
export function AskRiot({ name, tag }: RiotId) {
  const t = useTranslations('unknownPlayer');
  const tp = useTranslations('player');
  const router = useRouter();
  const [result, setResult] = useState<RefreshResult | null>(null);
  const [round, setRound] = useState(0);
  const asked = useRef(-1);

  useEffect(() => {
    if (asked.current === round) return;
    asked.current = round;
    askRefresh({ name, tag }).then((answer) => {
      setResult(answer);
      if (answer.status === 'ok') router.refresh();
    });
  }, [name, tag, round, router]);

  // Trop de demandes à la fois : on attend son tour, puis on redemande sans rien cliquer.
  const wait = result?.status === 'busy' ? result.wait : null;
  useEffect(() => {
    if (wait === null) return;
    const timer = window.setTimeout(() => setRound((r) => r + 1), wait);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const message = () => {
    if (!result) return t('asking');
    if (result.status === 'busy') return t('wait', { seconds: Math.ceil(result.wait / 1000) });
    if (result.status === 'unknown') return t('none');
    if (result.status === 'ok') return result.added > 0 ? t('asking') : t('noGames');
    return t(result.status);
  };

  const waiting = !result || result.status === 'busy' || (result.status === 'ok' && result.added > 0);
  return (
    <div className={styles.ask}>
      <p role="status">
        {waiting ? (
          <span className={styles.turn}>
            <Icon name="refresh" small />
          </span>
        ) : null}
        {message()}
      </p>
      {result?.status === 'down' ? (
        <button
          type="button"
          className={controls.button}
          onClick={() => {
            setResult(null);
            setRound(round + 1);
          }}
        >
          <Icon name="refresh" small />
          {tp('retry')}
        </button>
      ) : null}
    </div>
  );
}
