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
import { PlayerField, usePlayerField, type Problem } from './PlayerField';
import styles from './PlayerSearch.module.css';

/**
 * « Cherche un joueur » : Nom#TAG, suggestions prises dans les parties connues dès deux lettres, et les joueurs
 * suivis ou vus sur cet appareil. Entrée ouvre le profil tapé ou, pour un nom seul, le premier joueur proposé.
 * `brief` : le champ et une rangée de noms (l'accueil).
 */
export function PlayerSearch({ autoFocus = false, brief = false }: { autoFocus?: boolean; brief?: boolean }) {
  const t = useTranslations('playerSearch');
  const tp = useTranslations('playersPage');
  const { go, marker } = useGo();
  const id = useId();
  const [problem, setProblem] = useState<Problem | null>(null);
  const field = usePlayerField();
  const recent = useRecentPlayers();

  const open = (player: RiotId) => {
    field.setOpen(false);
    go(playerHref(player));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.querySelector('input');
    const target = await field.target();
    if (typeof target === 'object') return open(target);
    setProblem(target);
    input?.focus();
  };

  return (
    <div className={styles.search} data-brief={brief || undefined}>
      <form role="search" aria-label={t('title')} className={styles.form} onSubmit={submit} onChange={() => setProblem(null)}>
        <PlayerField field={field} label={t('label')} problem={problem ? `${id}-problem` : undefined} autoFocus={autoFocus} onPick={open} />
        <button type="submit" className={`${controls.button} ${controls.primary}`}>
          <Icon name="search" small />
          <span className={styles.word}>{t('submit')}</span>
        </button>
      </form>
      <p id={`${id}-problem`} className={styles.problem} role="alert">
        {problem === 'none' ? t('problem') : problem ? tp('down') : null}
      </p>
      {marker}
      {recent.length ? (
        <div className={styles.recent}>
          <p id={`${id}-recent`}>{t(recent.some((p) => p.followed) ? 'mine' : 'recent')}</p>
          <ul aria-labelledby={`${id}-recent`}>
            {recent.map((player) => (
              <li key={`${player.name}#${player.tag}`}>
                <Link href={playerHref(player)} prefetch={false}>
                  {player.followed ? (
                    <span className={styles.pin}>
                      <Icon name="pin" small solid />
                      <span className="sr-only">{t('followed')} </span>
                    </span>
                  ) : null}
                  <span className={styles.who}>
                    {player.name}
                    <span>#{player.tag}</span>
                  </span>
                  <span className={styles.places} aria-hidden="true">
                    {player.places.map((place, i) => (
                      <PlaceTile key={i} place={place} size="sm" />
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {recent.some((p) => !p.followed) ? (
            <button type="button" className={styles.forget} onClick={forgetPlayers}>
              {t('forget')}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
