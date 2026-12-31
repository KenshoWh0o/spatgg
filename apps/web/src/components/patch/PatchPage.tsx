import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import controls from '@/components/ui/controls.module.css';
import { Note } from '@/components/ui/Note';
import { Link } from '@/i18n/navigation';
import { CARD } from '@/lib/cards/format';
import { patches } from '@/lib/changes';
import { stats } from '@/lib/comps';
import { numbers, span } from '@/lib/format';
import { patchDay } from '@/lib/patch';
import { compShifts, isCovered, patchOf, patchVersions, patchView, unitShifts } from '@/lib/patch-view';
import { MetaMoves } from './MetaMoves';
import styles from './PatchPage.module.css';
import { PatchTool } from './PatchTool';

const cardOf = (version: string, locale: string) => `/api/patch/card/${version}?locale=${locale}`;

export async function patchMetadata(version: string): Promise<Metadata> {
  const patch = patchOf(version);
  if (!patch) return {};
  const locale = await getLocale();
  const t = await getTranslations('patchPage');
  return {
    title: t('title', { patch: version }),
    description: t(patch.upcoming ? 'upcomingDescription' : 'description', { patch: version, count: patchView(patch.diff, locale).rows.length }),
    // /patch montre toujours le patch en cours ; son adresse durable est celle de la version.
    alternates: { canonical: `${locale === 'fr' ? '' : `/${locale}`}/patch/${version}` },
    ...(patch.upcoming ? {} : { openGraph: { images: [{ url: cardOf(version, locale), ...CARD }] } }),
  };
}

/** La page d'un patch : chaque changement expliqué, et ce que la méta en a fait. */
export async function PatchPage({ version }: { version: string }) {
  const { diff } = patchOf(version)!;
  const locale = await getLocale();
  const t = await getTranslations('patchPage');
  const tn = await getTranslations('nav');
  const format = await getFormatter();
  const n = numbers(locale);
  const { rows } = patchView(diff, locale);
  const { meta } = stats;
  // Nos parties encadrent-elles ce patch ? Sinon rien n'est mesuré : la page n'a que la liste.
  const measured = isCovered(diff) ? { comps: compShifts(locale), units: unitShifts(locale), from: span(format, meta.previous!.from, meta.previous!.to), to: span(format, meta.from, meta.to) } : null;
  const { notes } = diff;
  const day = (date: string) => patchDay(date, locale);
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });

  const date = notes
    ? notes.updates.length
      ? t('releasedUpdated', { date: day(notes.published), updates: list.format(notes.updates.map(day)) })
      : t('released', { date: day(notes.published) })
    : diff.expected
      ? t('expected', { date: day(diff.expected) })
      : t('soon');
  const riot = notes ? (
    <>
      {notes.aim ? `${notes.aim[locale === 'en' ? 'en' : 'fr']} ` : null}
      <a href={notes.url[locale === 'en' ? 'en' : 'fr']} target="_blank" rel="noreferrer">
        {t('official')}
      </a>
    </>
  ) : (
    t('upcomingText', { count: diff.changes.length })
  );
  const [up, down] = [measured?.comps.up[0], measured?.comps.down[0]];

  return (
    <article>
      <PatchTool
        title={
          <>
            {tn('patch')} <span className="sr-only">{version}</span>
          </>
        }
        versions={
          <nav className={controls.segments} aria-label={t('versions')}>
            {patchVersions().map((v) => (
              <Link key={v} href={`/patch/${v}`} className={controls.segment} aria-current={v === version ? 'page' : undefined}>
                {v}{' '}
                {v === patches.current.to || v === patches.next?.to ? (
                  <span className={styles.state}>{t(v === patches.current.to ? 'current' : 'next')}</span>
                ) : null}
              </Link>
            ))}
          </nav>
        }
        date={date}
        summary={
          // Au téléphone, la date et le mot de Riot passent dans « Dans la méta », s'il y a de quoi l'ouvrir.
          <p className={styles.summary}>
            {up && down ? <b>{t('headline', { up: up.names.full, down: down.names.full })} </b> : null}
            {measured ? null : <span className={styles.phone}>{date}. </span>}
            <span className={measured ? styles.wide : undefined}>{riot}</span>
          </p>
        }
        share={notes ? { title: t('title', { patch: version }), card: cardOf(version, locale), file: `spatgg-patch-${version}.jpg` } : null}
        rows={rows}
        meta={
          measured ? (
            <MetaMoves comps={measured.comps} units={measured.units} dates={{ before: measured.from, after: measured.to }}>
              {date}. {riot}
            </MetaMoves>
          ) : null
        }
      />

      <Note title={t('method.title')}>
        {notes ? (
          <>
            <p>{t('method.source', { date: day(notes.checkedAt) })}</p>
            <p>{t('method.values')}</p>
          </>
        ) : (
          <p>{t('method.upcoming')}</p>
        )}
        {rows.some((row) => row.onlyThreeStars) ? <p>{t('method.three')}</p> : null}
        {rows.some((row) => row.kind === 'augment') ? <p>{t('list.augmentText')}</p> : null}
        {measured ? (
          <>
            <p>
              {t('method.sample', {
                previous: diff.from,
                patch: diff.to,
                gamesBefore: n.count(meta.previous!.games),
                gamesAfter: n.count(meta.games),
                before: measured.from,
                after: measured.to,
              })}
            </p>
            <p>{t('method.cause')}</p>
            <p>{t('method.touched')}</p>
            <p>{t('method.moves')}</p>
            <p>{t('method.units')}</p>
          </>
        ) : null}
      </Note>
    </article>
  );
}
