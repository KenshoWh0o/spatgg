import { useTranslations } from 'next-intl';
import { EmptyStage } from '@/components/stage/EmptyStage';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { Link } from '@/i18n/navigation';
import { playerHref, type RiotId } from '@/lib/players/address';
import type { FoundPlayer } from '@/lib/players/types';
import { AskRiot } from './AskRiot';
import { PlayerSearch } from './PlayerSearch';
import styles from './UnknownPlayer.module.css';

/** Un joueur absent de la base : on le demande à Riot aussitôt, et on montre les noms proches en attendant. */
export function UnknownPlayer({ id, similar }: { id: RiotId | null; similar: FoundPlayer[] }) {
  const t = useTranslations('unknownPlayer');
  const tu = useTranslations('ui');
  const tp = useTranslations('player');
  return (
    <EmptyStage title={id ? t('title', id) : t('badAddress')} back={{ href: '/players', before: tp('backBefore'), to: tp('back') }}>
      {id ? <AskRiot {...id} /> : null}
      {similar.length ? (
        <section className={styles.part}>
          <h2>{t('similar')}</h2>
          <ul className={styles.similar}>
            {similar.map((player) => (
              <li key={`${player.name}#${player.tag}`}>
                <Link href={playerHref(player)} prefetch={false}>
                  <span className={styles.who}>
                    <strong>
                      {player.name}
                      <span>#{player.tag}</span>
                    </strong>
                    <span className={styles.games}>{tu('games', { count: player.games })}</span>
                  </span>
                  <span className={styles.places} aria-hidden="true">
                    {player.places.slice(0, 5).map((place, i) => (
                      <PlaceTile key={i} place={place} size="sm" />
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className={styles.part}>
        <h2>{t('search')}</h2>
        <PlayerSearch />
      </section>
    </EmptyStage>
  );
}
