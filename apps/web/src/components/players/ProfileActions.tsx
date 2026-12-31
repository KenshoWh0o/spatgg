'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import controls from '@/components/ui/controls.module.css';
import { Drop } from '@/components/ui/Drop';
import { say } from '@/components/ui/Said';
import { Link, useRouter } from '@/i18n/navigation';
import type { RiotId } from '@/lib/players/address';
import { askRefresh, type RefreshResult } from '@/lib/players/ask';
import { toggleFollow, useFollowed } from '@/lib/players/recent';
import { sharePage } from '@/lib/share';
import styles from './ProfileActions.module.css';

/** « Mettre à jour » : demande à Riot les parties qui manquent, dit ce qui s'est passé, puis relit la page. */
function Refresh({ name, tag, knobs }: RiotId & { knobs: boolean }) {
  const t = useTranslations('player.refresh');
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [reading, read] = useTransition();
  const busy = asking || reading;

  const message = (result: RefreshResult) => {
    if (result.status === 'busy') return t('wait', { seconds: Math.ceil(result.wait / 1000) });
    if (result.status !== 'ok') return t(result.status);
    if (result.left > 0) return t('more', { count: result.added, left: result.left });
    return result.added > 0 ? t('added', { count: result.added }) : t('upToDate');
  };
  const onClick = async () => {
    if (busy) return;
    setAsking(true);
    const answer = await askRefresh({ name, tag });
    setAsking(false);
    // Un refus s'explique en une phrase : elle reste le temps d'être lue.
    say(message(answer), answer.status !== 'ok');
    if (answer.status === 'ok') read(() => router.refresh());
  };
  return (
    <button
      type="button"
      className={knobs ? `${controls.knob} ${styles.pill}` : `${controls.button} ${controls.primary}`}
      aria-disabled={busy || undefined}
      onClick={onClick}
    >
      <span className={styles.turn} data-turning={busy || undefined}>
        <Icon name="refresh" small />
      </span>
      {busy ? t('busy') : t('action')}
    </button>
  );
}

/** Suit un joueur sur cet appareil : il reste en tête des joueurs, sous chaque champ de recherche. */
function Follow({ name, tag, places, knobs }: RiotId & { places: number[]; knobs: boolean }) {
  const t = useTranslations('player');
  const followed = useFollowed({ name, tag });
  const text = t(followed ? 'followed' : 'follow');
  return (
    <button type="button" className={knobs ? controls.knob : controls.button} aria-pressed={followed} onClick={() => toggleFollow({ name, tag, places })}>
      <Icon name="pin" small={!knobs} solid={followed} />
      {knobs ? <span className="sr-only">{text}</span> : text}
    </button>
  );
}

/**
 * Ce qu'on fait d'un profil. Ordinateur : des boutons. `knobs`, au téléphone : les mêmes, en ronds sombres posés sur
 * l'illustration. Ce qui sert le moins souvent est rangé sous « Plus ».
 */
export function ProfileActions({ name, tag, places, card, knobs = false }: RiotId & { places: number[]; card: string; knobs?: boolean }) {
  const t = useTranslations('player');
  const share = async () => {
    const how = await sharePage(`${name}#${tag}`);
    if (how !== 'shared') say(t(how === 'copied' ? 'share.linkDone' : 'share.linkFailed'));
  };
  return (
    <div className={knobs ? styles.knobs : styles.buttons}>
      <Refresh name={name} tag={tag} knobs={knobs} />
      <Follow name={name} tag={tag} places={places} knobs={knobs} />
      <Drop
        className={knobs ? controls.knob : controls.button}
        face={
          knobs ? (
            <>
              <Icon name="more" />
              <span className="sr-only">{t('moreActions')}</span>
            </>
          ) : (
            <>
              {t('moreActions')}
              <Icon name="down" small />
            </>
          )
        }
      >
        <Link href={{ pathname: '/players/compare', query: { a: `${name}-${tag}` } }} prefetch={false}>
          <Icon name="players" small />
          {t('compare')}
        </Link>
        <button type="button" onClick={share}>
          <Icon name="share" small />
          {t('share.action')}
        </button>
        <a href={card} download={`spatgg-${name}-${tag}.jpg`}>
          <Icon name="download" small />
          {t('share.card')}
        </a>
      </Drop>
    </div>
  );
}
