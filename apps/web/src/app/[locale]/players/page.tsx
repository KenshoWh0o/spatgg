import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { CompareForm } from '@/components/players/CompareForm';
import { PlayerSearch } from '@/components/players/PlayerSearch';
import { Fold } from '@/components/ui/Fold';
import { PageHead } from '@/components/ui/PageHead';
import { Link } from '@/i18n/navigation';
import { numbers, span } from '@/lib/format';
import { playerHref } from '@/lib/players/address';
import { coverage, topPlayers } from '@/lib/players/server';
import styles from './page.module.css';

/** Parties minimales pour entrer dans le tableau, et nombre de joueurs montrés. */
const GAMES = 10;
const SHOWN = 20;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('playersPage');
  return { title: t('title'), description: t('description') };
}

/** Joueurs : chercher un profil, retrouver les siens, et ce que la base connaît. */
export default async function PlayersPage() {
  const t = await getTranslations('playersPage');
  const tc = await getTranslations('compare');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const [known, top] = await Promise.all([coverage(), topPlayers(GAMES, SHOWN)]);
  const scope = known.ok && known.data.from && known.data.to ? known.data : null;
  const players = top.ok ? top.data : [];

  return (
    <>
      <PageHead
        title={t('title')}
        note={
          scope
            ? t('known', { players: n.count(scope.players), matches: n.count(scope.matches), span: span(format, scope.from!, scope.to!) })
            : t('down')
        }
      />
      <div className={styles.page}>
        <div className={styles.search}>
          <PlayerSearch autoFocus />
          {scope ? <p className={styles.quiet}>{t('hint')}</p> : null}
        </div>
        <Fold title={tc('title')} summary={tc('short')}>
          <CompareForm a="" b="" />
        </Fold>
        {players.length ? (
          <section className={styles.top} aria-labelledby="moyennes">
            <div className={styles.head}>
              <h2 id="moyennes">{t('topTitle')}</h2>
              <p className={styles.quiet}>{t('topText', { games: GAMES })}</p>
            </div>
            <table>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">{t('top.rank')}</span>
                  </th>
                  <th scope="col">{t('top.player')}</th>
                  <th scope="col">{t('top.games')}</th>
                  <th scope="col">{t('top.avg')}</th>
                  <th scope="col">{t('top.top4')}</th>
                  <th scope="col">{t('top.wins')}</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p, i) => (
                  <tr key={`${p.name}#${p.tag}`} data-player="">
                    <td>{i + 1}</td>
                    <th scope="row">
                      <Link href={playerHref(p)} prefetch={false}>
                        <span>
                          {p.name}
                          <span>#{p.tag}</span>
                        </span>
                        {/* Téléphone : les deux colonnes qui n'ont pas la place, écrites sous le nom. */}
                        <small>{t('top.line', { games: p.games, wins: n.percent(p.wins / p.games) })}</small>
                      </Link>
                    </th>
                    <td>{n.count(p.games)}</td>
                    <td>{n.place(p.avg)}</td>
                    <td>{n.percent(p.top4 / p.games)}</td>
                    <td>{n.percent(p.wins / p.games)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </div>
    </>
  );
}
