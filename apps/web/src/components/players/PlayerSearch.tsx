'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { PlaceTile } from '@/components/stage/PlaceTile';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { useGo } from '@/i18n/use-go';
import { playerHref, type RiotId } from '@/lib/players/address';
import { forgetPlayers, useRecentPlayers } from '@/lib/players/recent';
import { PlayerField, usePlayerField } from './PlayerField';
import styles from './PlayerSearch.module.css';

/**
 * « Cherche un joueur » : Nom#TAG, suggestions prises dans les parties connues dès deux lettres, et les joueurs
 * suivis ou vus sur cet appareil. Entrée ouvre le profil tapé ou, pour un nom seul, le premier joueur proposé.
 */
export function PlayerSearch({ autoFocus = false }: { autoFocus?: boolean }) {
  const t = useTranslations('playerSearch');
  const { go, marker } = useGo();
  const problemId = useId();
  const [problem, setProblem] = useState(false);
  const field = usePlayerField();
  const recent = useRecentPlayers();

  const open = (player: RiotId) => {
    field.setOpen(false);
    go(playerHref(player));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = field.target();
    if (target) return open(target);
    setProblem(true);
    event.currentTarget.querySelector('input')?.focus();
  };

  return (
    <div className={styles.search}>
      <form role="search" aria-label={t('title')} onSubmit={submit} onChange={() => setProblem(false)}>
        <PlayerField
          field={field}
          label={t('label')}
          problem={problem ? problemId : undefined}
          autoFocus={autoFocus}
          onPick={open}
        >
          <button type="submit" className={`${controls.button} ${controls.primary} ${styles.submit}`}>
            <Icon name="search" small />
            <span>{t('submit')}</span>
          </button>
        </PlayerField>
      </form>
      <p id={problemId} className={styles.problem} role="alert">
        {problem ? t('problem') : null}
      </p>
      {marker}
      {recent.length ? (
        <div className={styles.recent}>
          <h3>{t(recent.some((p) => p.followed) ? 'mine' : 'recent')}</h3>
          <ul>
            {recent.map((player) => (
              <li key={`${player.name}#${player.tag}`}>
                <Link href={playerHref(player)} className={controls.chip} prefetch={false}>
                  {player.followed ? (
                    <span className={styles.pin}>
                      <Icon name="pin" small />
                      <span className="sr-only">{t('followed')} </span>
                    </span>
                  ) : null}
                  <span className={styles.who}>
                    {player.name}
                    <span className={styles.tag}>#{player.tag}</span>
                  </span>
                  <span className={styles.dots} aria-hidden="true">
                    {player.places.map((place, i) => (
                      <PlaceTile key={i} place={place} size="sm" />
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {recent.some((p) => !p.followed) ? (
            <button type="button" className={`${controls.button} ${controls.quiet}`} onClick={forgetPlayers}>
              {t('forget')}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
