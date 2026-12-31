import { getLocale, getTranslations } from 'next-intl/server';
import { BestComps } from '@/components/home/BestComps';
import { Icon } from '@/components/icons/Icon';
import { CompMoves } from '@/components/patch/CompMoves';
import { PlayerSearch } from '@/components/players/PlayerSearch';
import { ItemIcon } from '@/components/stage/ItemIcon';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import { patches } from '@/lib/changes';
import { bestRows } from '@/lib/comp-rows';
import { comps, stats, statsVisible } from '@/lib/comps';
import { numbers } from '@/lib/format';
import { components, game, shortName } from '@/lib/game';
import { compShifts, isCovered } from '@/lib/patch-view';
import { TOOLS } from '@/lib/tools';
import { itemView } from '@/lib/views';
import styles from './page.module.css';

/** Compos montrées, et compos de chaque côté de ce que le patch a déplacé. */
const BEST = 10;
const MOVED = 3;

/**
 * Accueil, en un écran d'ordinateur : un joueur à chercher, les meilleures compos, ce que le patch a déplacé, où mènent
 * les composants qu'on a, et les outils.
 */
export default async function Home() {
  const t = await getTranslations('home');
  const tm = await getTranslations('metaPage');
  const tt = await getTranslations('tools');
  const locale = await getLocale();
  const n = numbers(locale);
  const { meta } = stats;
  const best = t('best', { count: BEST });
  const moves = statsVisible && meta.previous && isCovered(patches.current) ? compShifts(locale) : null;

  return (
    <div className={styles.home}>
      <h1 className="sr-only">{t('title')}</h1>
      <div className={styles.page}>
        <PlayerSearch brief />

        {statsVisible ? (
          <section className={styles.best} aria-labelledby="meilleures">
            <h2 id="meilleures">{best}</h2>
            <p>{tm('note', { patch: meta.patch, games: n.count(meta.games) })}</p>
            <BestComps {...bestRows(locale, BEST)} previous={meta.previous?.patch ?? null} label={best} />
            <Link href="/meta" className={`${controls.button} ${styles.all}`}>
              {t('all', { count: comps.length })}
            </Link>
          </section>
        ) : null}

        {moves ? (
          <section className={styles.moves} aria-labelledby="deplace">
            <h2 id="deplace">{t('movesTitle', { patch: meta.patch })}</h2>
            <p>{t('movesText', { before: meta.previous!.patch, patch: meta.patch })}</p>
            <CompMoves way="up" comps={moves.up.slice(0, MOVED)} />
            <CompMoves way="down" comps={moves.down.slice(0, MOVED)} />
            <Link href="/patch" className={styles.more}>
              {t('movesAll')}
            </Link>
          </section>
        ) : null}

        {statsVisible ? (
          <section className={styles.objects} aria-labelledby="objets">
            <h2 id="objets" data-tip={`text:${t('partsText')}`}>
              {tm('hand.title')}
            </h2>
            <p>{t('partsText')}</p>
            <ul className={styles.parts}>
              {components.map((component) => (
                <li key={component.id}>
                  <Link href={{ pathname: '/meta', query: { c: component.id.replace('DA_Component_', '') } }} className={styles.part}>
                    <ItemIcon item={itemView(component.id, locale)} size="lg" />
                    <span aria-hidden="true">{shortName(component, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className={styles.use} aria-labelledby="outils">
          <h2 id="outils">{t('toolsTitle')}</h2>
          <ul className={styles.tools}>
            {TOOLS.map(({ key, href, icon }) => (
              <li key={key}>
                <Link href={href} className={styles.tool}>
                  <Icon name={icon} />
                  <b>{tt(`${key}.name`)}</b>
                  <span>{tt(`${key}.text`, { count: game.unlocks.length })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
