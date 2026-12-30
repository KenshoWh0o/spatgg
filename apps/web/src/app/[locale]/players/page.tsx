import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { CompareForm } from '@/components/players/CompareForm';
import { PlayerSearch } from '@/components/players/PlayerSearch';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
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
    <div className={styles.page}>
      <section className={styles.search}>
        <h1>{t('title')}</h1>
        <PlayerSearch autoFocus />
        <p className={styles.quiet}>
          {scope
            ? t('known', {
                players: n.count(scope.players),
                matches: n.count(scope.matches),
                span: format.dateTimeRange(new Date(scope.from!), new Date(scope.to!), { day: 'numeric', month: 'long' }),
              })
            : t('down')}
        </p>
      </section>

      <section className={styles.compare} aria-labelledby="comparer">
        <h2 id="comparer">{tc('title')}</h2>
        <p className={styles.quiet}>{tc('hint')}</p>
        <CompareForm a="" b="" />
      </section>

      {players.length ? (
        <section className={styles.top} aria-labelledby="moyennes">
          <h2 id="moyennes">{t('topTitle')}</h2>
          <p className={styles.quiet}>{t('topText', { games: GAMES })}</p>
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
                <tr key={`${p.name}#${p.tag}`}>
                  <td>{i + 1}</td>
                  <th scope="row">
                    <Link href={playerHref(p)} prefetch={false}>
                      <strong>
                        {p.name}
                        <span>#{p.tag}</span>
                      </strong>
                    </Link>
                  </th>
                  <td>{n.count(p.games)}</td>
                  <td>
                    <b data-tier={averageTier(p.avg)}>{n.place(p.avg)}</b>
                  </td>
                  <td>{n.percent(p.top4 / p.games)}</td>
                  <td>{n.percent(p.wins / p.games)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
