'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { useEarlyInput } from '@/lib/early-input';
import type { RiotId } from '@/lib/players/address';
import { usePlayerSuggestions } from '@/lib/players/suggest';
import { chooseTarget } from '@/lib/players/target';
import styles from './PlayerField.module.css';

/** État d'un champ « Nom#TAG » : le texte, les propositions, et le joueur que la touche Entrée désigne. */
export function usePlayerField(initial = '') {
  const [query, setQuery] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { players } = usePlayerSuggestions(query, open);
  return {
    query,
    setQuery,
    players,
    active,
    shown: open && players.length > 0,
    setOpen,
    setActive,
    type(text: string) {
      setQuery(text);
      setOpen(true);
      setActive(-1);
    },
    /** Écrit un joueur choisi dans le champ et referme les propositions. */
    fill({ name, tag }: RiotId) {
      setQuery(`${name}#${tag}`);
      setOpen(false);
      setActive(-1);
    },
    target: (): RiotId | null => (active >= 0 && players[active] ? players[active] : chooseTarget(query, players)),
  };
}
export type PlayerFieldState = ReturnType<typeof usePlayerField>;

/** Le champ : joueurs proposés dès deux lettres, flèches pour choisir. `children` : ce qui suit la saisie. */
export function PlayerField({
  field,
  label,
  name,
  problem,
  autoFocus = false,
  onPick,
  children,
}: {
  field: PlayerFieldState;
  label: string;
  /** Nom du champ dans un formulaire qui marche aussi sans JavaScript. */
  name?: string;
  /** Identifiant du message d'erreur affiché, s'il y en a un. */
  problem?: string;
  autoFocus?: boolean;
  onPick: (player: RiotId) => void;
  children?: ReactNode;
}) {
  const t = useTranslations('playerSearch');
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const { players, shown, active, setActive, setOpen } = field;
  useEarlyInput(input, field.query, field.setQuery);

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
    <div
      className={styles.box}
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
          name={name}
          role="combobox"
          aria-label={label}
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem}
          placeholder={t('placeholder')}
          value={field.query}
          onChange={(event) => field.type(event.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {children}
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
            // Le champ garde le focus : le clic choisit le joueur avant que la liste ne se ferme.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(player)}
          >
            <span className={styles.who}>
              {player.name}
              <span>#{player.tag}</span>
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
    </div>
  );
}
