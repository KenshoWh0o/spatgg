import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Lineup } from '@/components/home/Lineup';
import { Icon, type IconName } from '@/components/icons/Icon';
import { PlayerSearch } from '@/components/players/PlayerSearch';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { Link } from '@/i18n/navigation';
import { comps, compNames, stats, statsVisible } from '@/lib/comps';
import { numbers } from '@/lib/format';
import { game } from '@/lib/game';
import { lineup } from '@/lib/lineup';
import { trendOf } from '@/lib/trend';
import { itemView, unitView } from '@/lib/views';
import styles from './page.module.css';

const TOOLS: { key: 'planner' | 'items' | 'reroll' | 'openings'; icon: IconName }[] = [
  { key: 'planner', icon: 'planner' },
  { key: 'items', icon: 'items' },
  { key: 'reroll', icon: 'reroll' },
  { key: 'openings', icon: 'encounters' },
];

/**
 * Accueil, dans l'ordre des questions d'un joueur : un profil à ouvrir, la compo à jouer (l'affiche), ce que le patch
 * a bougé, ce que valent les composants déjà en main, puis les outils.
 */
export default async function Home() {
  const t = await getTranslations('home');
  const tu = await getTranslations('ui');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const { meta } = stats;
  const dates = format
    .dateTimeRange(new Date(meta.from), new Date(meta.to), { day: 'numeric', month: 'long' })
    .replace(/\s/g, '\u00a0')
    .replace(/–/g, '–\u2060');
  const moves = comps
    .map((comp) => ({ comp, trend: trendOf(comp) }))
    .filter((x) => x.trend && x.trend.way !== 'steady')
    .sort((a, b) => a.trend!.delta - b.trend!.delta);
  const movers = [...moves.filter((x) => x.trend!.delta < 0).slice(0, 3), ...moves.filter((x) => x.trend!.delta > 0).slice(-3)];
  const components = game.items.filter((i) => i.kind === 'component');

  return (
    <>
      <h1 className="sr-only">{t('title')}</h1>
      <section className={styles.search} aria-labelledby="joueur">
        <h2 id="joueur">{t('searchTitle')}</h2>
        <PlayerSearch />
      </section>

      {statsVisible ? (
        <section className={styles.meta} aria-labelledby="affiche">
          <header>
            <h2 id="affiche">{t('posterTitle', { patch: meta.patch })}</h2>
            <p>{t('posterScope', { games: n.count(meta.games), dates })}</p>
          </header>
          <Lineup groups={lineup(locale)} />
        </section>
      ) : null}

      {statsVisible && meta.previous && movers.length ? (
        <section className={styles.block} aria-labelledby="patch">
          <header>
            <h2 id="patch">{t('moversTitle', { patch: meta.patch })}</h2>
            <p>{t('moversText', { before: meta.previous.patch })}</p>
          </header>
          <ul className={styles.movers}>
            {movers.map(({ comp, trend }) => {
              const names = compNames(comp, locale);
              const way = trend!.delta < 0 ? 'up' : 'down';
              return (
                <li key={comp.id}>
                  <Link href={`/meta/${comp.id}`} className={styles.mover}>
                    <Portrait unit={unitView(comp.carry, locale)} size="lg" named={false} tip={false} />
                    <span className={styles.moverName}>
                      {names.lead} <span>{names.trait}</span>
                    </span>
                    <span className={styles.moverMove} data-way={way}>
                      <span className={styles.arrow} aria-hidden="true" />
                      <span className="sr-only">{t(way)} </span>
                      <s>{n.place(comp.previous!.avg)}</s> <b>{n.place(comp.avg)}</b>
                      <span className="sr-only"> {tu('avg')}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/patch" className={styles.more}>
            {t('moversMore', { patch: meta.patch })}
          </Link>
        </section>
      ) : null}

      <section className={styles.block} aria-labelledby="composants">
        <header>
          <h2 id="composants">{t('haveTitle')}</h2>
          <p>{t('haveText')}</p>
        </header>
        <ul className={styles.pad}>
          {components.map((component) => {
            const item = itemView(component.id, locale);
            return (
              <li key={item.id}>
                <Link href={{ pathname: '/have', query: { c: item.id.replace('DA_Component_', '') } }} className={styles.key}>
                  <ItemIcon item={item} size="lg" named={false} tip={false} />
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="outils">
        <header>
          <h2 id="outils">{t('toolsTitle')}</h2>
        </header>
        <ul className={styles.tools}>
          {TOOLS.map((tool) => (
            <li key={tool.key}>
              <Link href={`/tools/${tool.key}`} className={styles.tool}>
                <Icon name={tool.icon} />
                <span className={styles.toolName}>{t(`tools.${tool.key}.name`)}</span>
                <span className={styles.toolText}>{t(`tools.${tool.key}.text`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
