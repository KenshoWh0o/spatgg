import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { MetaTool } from '@/components/meta/MetaTool';
import { Note } from '@/components/ui/Note';
import { PageHead } from '@/components/ui/PageHead';
import { compRows } from '@/lib/comp-rows';
import { stats, statsVisible } from '@/lib/comps';
import { numbers, span } from '@/lib/format';
import { partsOf } from '@/lib/have-data';
import { FRAMES, mapLayout } from '@/lib/meta-map';
import styles from './page.module.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/** Méta : toutes les compos du patch, en tableau ou sur un graphique. Les explications sont repliées en bas. */
export default async function Page() {
  const t = await getTranslations('metaPage');
  if (!statsVisible) return <PageHead title={t('title')} note={t('off')} />;

  const tc = await getTranslations('comp');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const { meta } = stats;
  const { rows, units, items } = compRows(locale);
  const previous = meta.previous?.patch ?? null;
  return (
    <>
      <MetaTool
        rows={rows}
        units={units}
        items={items}
        maps={{ wide: mapLayout(rows, FRAMES.wide), phone: mapLayout(rows, FRAMES.phone) }}
        games={meta.games}
        patch={meta.patch}
        previous={previous}
        parts={partsOf(locale)}
      />
      <Note title={t('readTitle')}>
        <p>{t('readLight')}</p>
        <p>{t('readText')}</p>
        <p>{t('readTiers')}</p>
        {previous ? <p>{t('readTrend', { patch: previous })}</p> : null}
        <p>
          {t('scope', { games: n.count(meta.games), dates: span(format, meta.from, meta.to) })}{' '}
          {tc('patchMid', { date: format.dateTime(new Date(meta.to), { day: 'numeric', month: 'long' }) })}
        </p>
        <p>{t('readRare', { comps: meta.rare.comps, boards: meta.rare.boards, unclassified: meta.unclassified })}</p>
        <p>{t('mapApart')}</p>
        <p className={styles.keys}>{t('keys')}</p>
      </Note>
      <Note title={t('hand.howTitle')}>
        <p>{t('hand.howStart')}</p>
        {(['items', 'emblems', 'units'] as const).map((key) => (
          <p key={key}>{t(`hand.how.${key}`)}</p>
        ))}
        <p>{t('hand.howEnd')}</p>
      </Note>
    </>
  );
}
