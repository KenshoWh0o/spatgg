'use client';

import { useId, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { PlaceTile } from '@/components/stage/PlaceTile';
import controls from '@/components/ui/controls.module.css';
import { Link, useRouter } from '@/i18n/navigation';
import { useEarlyInput } from '@/lib/early-input';
import { playerHref, type RiotId } from '@/lib/players/address';
import { forgetPlayers, useRecentPlayers } from '@/lib/players/recent';
import { usePlayerSuggestions } from '@/lib/players/suggest';
import { chooseTarget } from '@/lib/players/target';
import styles from './PlayerSearch.module.css';

/**
 * « Cherche un joueur » : Nom#TAG, suggestions prises dans les parties connues dès deux lettres, et les profils
 * déjà ouverts sur cet appareil. Entrée ouvre le profil tapé ou, pour un nom seul, le premier joueur proposé.
 */
export function PlayerSearch({ autoFocus = false }: { autoFocus?: boolean }) {
  const t = useTranslations('playerSearch');
  const router = useRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [problem, setProblem] = useState(false);
  const found = usePlayerSuggestions(query, open);
  const recent = useRecentPlayers();
  useEarlyInput(input, query, setQuery);

  const players = found.players;
  const shown = open && players.length > 0;

  const go = (player: RiotId) => {
    setOpen(false);
    router.push(playerHref(player));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const target = active >= 0 && players[active] ? players[active] : chooseTarget(query, players);
    if (target) return go(target);
    setProblem(true);
    input.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') return setOpen(false);
    if (!shown || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    // -1 : le champ lui-même ; les flèches font le tour du champ et des propositions.
    const stops = players.length + 1;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    setActive((index) => ((index + 1 + step + stops) % stops) - 1);
  };

  return (
    <div className={styles.search}>
      <form
        role="search"
        aria-label={t('title')}
        className={styles.form}
        onSubmit={submit}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
      >
        <div className={styles.field}>
          <span className={styles.region} title={t('regionHint')}>
            EUW
          </span>
          <input
            ref={input}
            role="combobox"
            aria-label={t('label')}
            aria-expanded={shown}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
            aria-invalid={problem || undefined}
            aria-describedby={problem ? `${listId}-problem` : undefined}
            placeholder={t('placeholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setActive(-1);
              setProblem(false);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            autoFocus={autoFocus}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
          />
          <button type="submit" className={`${controls.button} ${controls.primary} ${styles.submit}`}>
            <Icon name="search" small />
            <span>{t('submit')}</span>
          </button>
        </div>
        <ul id={listId} role="listbox" aria-label={t('listLabel')} className={styles.list} hidden={!shown}>
          {players.map((player, i) => (
            <li
              key={`${player.name}#${player.tag}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={styles.option}
              onMouseMove={() => i !== active && setActive(i)}
              // Le champ garde le focus : le clic ouvre le profil avant que la liste ne se ferme.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => go(player)}
            >
              <span className={styles.who}>
                {player.name}
                <span className={styles.tag}>#{player.tag}</span>
              </span>
              <span className={styles.known}>{t('games', { count: player.games })}</span>
              <span className={styles.places} aria-hidden="true">
                {player.places.slice(0, 5).map((place, k) => (
                  <PlaceTile key={k} place={place} size="sm" />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </form>
      <p id={`${listId}-problem`} className={styles.problem} role="alert">
        {problem ? t('problem') : null}
      </p>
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
