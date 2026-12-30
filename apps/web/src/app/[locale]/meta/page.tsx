import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { MetaMap } from '@/components/meta/MetaMap';
import { Portrait } from '@/components/stage/Portrait';
import { Link } from '@/i18n/navigation';
import { comps, compNames, stats, statsVisible } from '@/lib/comps';
import { numbers } from '@/lib/format';
import { trendOf } from '@/lib/trend';
import { unitView } from '@/lib/views';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/** Méta : la liste des compos vient du layout ; ici, la vue d'ensemble : la carte, ce qui bouge, comment lire. */
export default async function Page() {
  const t = await getTranslations('metaPage');
  const tu = await getTranslations('ui');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const { meta } = stats;
  if (!statsVisible) {
    return (
      <div className={styles.head}>
        <h1>{t('title')}</h1>
        <p>{t('off')}</p>
      </div>
    );
  }
  const dates = format
    .dateTimeRange(new Date(meta.from), new Date(meta.to), { day: 'numeric', month: 'long' })
    .replace(/\s/g, '\u00a0')
    .replace(/–/g, '–\u2060');
  const moves = comps
    .map((comp) => ({ comp, trend: trendOf(comp) }))
    .filter((x) => x.trend && x.trend.way !== 'steady')
    .sort((a, b) => a.trend!.delta - b.trend!.delta);
  const sides = [
    { key: 'up' as const, list: moves.filter((x) => x.trend!.way === 'up').slice(0, 5) },
    { key: 'down' as const, list: moves.filter((x) => x.trend!.way === 'down').reverse().slice(0, 5) },
  ];

  return (
    <>
      <header className={styles.head}>
        <h1>{t('title')}</h1>
        <p className={styles.lead}>{t('intro', { patch: meta.patch })}</p>
        <p className={styles.quiet}>{t('scope', { games: n.count(meta.games), dates })}</p>
      </header>

      <section className={styles.map} aria-labelledby="carte">
        <h2 id="carte">{t('mapTitle')}</h2>
        <p className={styles.text}>{t('mapText')}</p>
        <MetaMap />
      </section>

      {meta.previous && moves.length ? (
        <section className={styles.section} aria-labelledby="mouvements">
          <h2 id="mouvements">{t('moversTitle')}</h2>
          <p className={styles.text}>{t('moversText', { before: meta.previous.patch, after: meta.patch })}</p>
          <div className={styles.sides}>
            {sides.map(({ key, list }) => (
              <div key={key}>
                <h3>{t(key)}</h3>
                <ul>
                  {list.map(({ comp, trend }) => {
                    const names = compNames(comp, locale);
                    return (
                      <li key={comp.id}>
                        <Link href={`/meta/${comp.id}`} className={styles.move}>
                          <Portrait unit={unitView(comp.carry, locale)} named={false} tip={false} />
                          <span className={styles.moveName}>
                            {names.lead} <span>{names.trait}</span>
                          </span>
                          <span className={styles.moveFrom}>
                            {n.place(comp.previous!.avg)}
                            <span className="sr-only"> → </span>
                          </span>
                          <span className={styles.moveTo} data-way={key}>
                            {n.place(comp.avg)}
                          </span>
                          <span className="sr-only">
                            {tu('avg')}, {n.signed(trend!.delta)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="lire">
        <h2 id="lire">{t('readTitle')}</h2>
        <p className={styles.text}>{t('readText')}</p>
        <p className={styles.text}>{t('readTiers')}</p>
        <p className={styles.text}>
          {t('readRare', { comps: meta.rare.comps, boards: meta.rare.boards, unclassified: meta.unclassified })}
        </p>
      </section>
    </>
  );
}
