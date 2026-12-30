import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { ShareButtons } from '@/components/players/ShareButtons';
import { StageArt } from '@/components/stage/StageArt';
import controls from '@/components/ui/controls.module.css';
import { JumpNav } from '@/components/ui/JumpNav';
import { Link } from '@/i18n/navigation';
import { CARD } from '@/lib/cards/format';
import { patches } from '@/lib/changes';
import { stats } from '@/lib/comps';
import { numbers, span } from '@/lib/format';
import { patchDay } from '@/lib/patch';
import { compShifts, isCovered, patchFaces, patchOf, patchVersions, patchView, unitShifts } from '@/lib/patch-view';
import { artView } from '@/lib/views';
import { CompMoves, UnitMoves } from './MetaMoves';
import { PatchExplorer } from './PatchExplorer';
import { PatchList } from './PatchList';
import styles from './PatchPage.module.css';

/** Champions montrés de chaque côté, dans « ceux qui ont suivi ». */
const FOLLOWED = 8;

const cardOf = (version: string, locale: string) => `/api/patch/card/${version}?locale=${locale}`;

export async function patchMetadata(version: string): Promise<Metadata> {
  const patch = patchOf(version);
  if (!patch) return {};
  const locale = await getLocale();
  const t = await getTranslations('patchPage');
  return {
    title: t('title', { patch: version }),
    description: t(patch.upcoming ? 'upcomingDescription' : 'description', { patch: version, count: patch.diff.changes.length }),
    // /patch montre toujours le patch en cours ; son adresse durable est celle de la version.
    alternates: { canonical: `${locale === 'fr' ? '' : `/${locale}`}/patch/${version}` },
    ...(patch.upcoming ? {} : { openGraph: { images: [{ url: cardOf(version, locale), ...CARD }] } }),
  };
}

function Section({ id, title, text, children }: { id: string; title: string; text?: string; children: ReactNode }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-titre`}>
      <h2 id={`${id}-titre`}>{title}</h2>
      {text ? <p className={styles.intro}>{text}</p> : null}
      {children}
    </section>
  );
}

/** La page d'un patch : ce qui change d'un regard, ce que la méta en a fait, puis chaque changement expliqué. */
export async function PatchPage({ version }: { version: string }) {
  const { diff, upcoming } = patchOf(version)!;
  const locale = await getLocale();
  const t = await getTranslations('patchPage');
  const format = await getFormatter();
  const n = numbers(locale);
  const view = patchView(diff, locale);
  const covered = isCovered(diff);
  const comps = compShifts(locale);
  const units = unitShifts(locale);
  const { notes } = diff;
  const day = (date: string) => patchDay(date, locale);
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });
  const { meta } = stats;
  const next = patches.next && !upcoming ? patches.next : null;
  const has = (kind: string) => view.rows.some((row) => row.kind === kind);
  const language = locale === 'en' ? 'en' : 'fr';

  const sections = [
    ...(upcoming ? [] : ['wall']),
    ...(covered ? ['moves'] : []),
    ...['champion', 'trait', 'item', 'augment'].filter(has),
    ...(view.system.length ? ['system'] : []),
    ...(next ? ['next'] : []),
  ] as ('wall' | 'moves' | 'champion' | 'trait' | 'item' | 'augment' | 'system' | 'next')[];

  return (
    <article className={styles.page}>
      <header className={styles.scene}>
        <StageArt arts={patchFaces(diff).map(artView)} className={styles.art} />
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
        <div className={styles.heading}>
          <h1>{t('title', { patch: version })}</h1>
          {covered && comps.up.length && comps.down.length ? (
            <p className={styles.headline}>{t('headline', { up: comps.up[0].names.full, down: comps.down[0].names.full })}</p>
          ) : null}
          {notes ? (
            <>
              <p className={styles.date}>
                {notes.updates.length
                  ? t('releasedUpdated', { date: day(notes.published), updates: list.format(notes.updates.map(day)) })
                  : t('released', { date: day(notes.published) })}
                {'. '}
                <a href={notes.url[language]} target="_blank" rel="noreferrer">
                  {t('official')}
                </a>
              </p>
              {notes.aim ? <p className={styles.aim}>{notes.aim[language]}</p> : null}
            </>
          ) : (
            <>
              <p className={styles.date}>{diff.expected ? t('expected', { date: day(diff.expected) }) : t('soon')}</p>
              <p className={styles.aim}>{t('upcomingText', { count: diff.changes.length })}</p>
            </>
          )}
        </div>
        {notes ? (
          <div className={styles.actions}>
            <ShareButtons title={t('title', { patch: version })} card={cardOf(version, locale)} file={`spatgg-patch-${version}.jpg`} label={t('share.image')} />
          </div>
        ) : null}
      </header>

      {sections.length > 1 ? (
        <JumpNav label={t('sections.label')} className={styles.jump} items={sections.map((id) => ({ id, label: t(`sections.${id}`) }))} />
      ) : null}

      {upcoming ? null : (
        <Section id="wall" title={t('wall.title')} text={t('wall.text')}>
          <PatchExplorer wall={view.wall} aside={view.aside} augments={view.augments} rows={view.rows} />
        </Section>
      )}

      {covered ? (
        <Section
          id="moves"
          title={t('moves.title')}
          text={t('moves.text', {
            before: span(format, meta.previous!.from, meta.previous!.to),
            after: span(format, meta.from, meta.to),
          })}
        >
          <CompMoves up={comps.up} down={comps.down} />
          <h3 className={styles.sub}>{t('moves.unitsTitle')}</h3>
          <p className={styles.intro}>{t('moves.unitsText')}</p>
          <UnitMoves up={units.up.slice(0, FOLLOWED)} down={units.down.slice(0, FOLLOWED)} />
        </Section>
      ) : null}

      <Section id="changes" title={t('list.title')}>
        <PatchList
          rows={view.rows}
          counts={view.counts}
          extra={
            view.system.length ? (
              <section id="system" className={styles.system} aria-labelledby="system-titre">
                <h3 id="system-titre">{t('system.title')}</h3>
                <ul>
                  {view.system.map((rule) => (
                    <li key={rule.name}>
                      <h4>{rule.name}</h4>
                      {rule.extra.map((x) => (
                        <p key={x.text}>{x.text}</p>
                      ))}
                      {rule.why ? <p className={styles.quiet}>{rule.why}</p> : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null
          }
        />
      </Section>

      {next ? (
        <section id="next" className={styles.next} aria-labelledby="next-titre">
          <div>
            <h2 id="next-titre">{t('nextTitle', { patch: next.to })}</h2>
            <p>
              {next.expected ? `${t('expected', { date: day(next.expected) })}. ` : ''}
              {t('upcomingText', { count: next.changes.length })}
            </p>
          </div>
          <Link href={`/patch/${next.to}`} className={controls.button}>
            {t('nextLink')}
          </Link>
        </section>
      ) : null}

      <section className={styles.method} aria-labelledby="method-titre">
        <h2 id="method-titre">{t('method.title')}</h2>
        {notes ? (
          <>
            <p>{t('method.source', { date: day(notes.checkedAt) })}</p>
            <p>{t('method.values')}</p>
          </>
        ) : (
          <p>{t('method.upcoming')}</p>
        )}
        {covered ? (
          <>
            <p>
              {t('method.sample', {
                previous: diff.from,
                patch: diff.to,
                gamesBefore: n.count(meta.previous!.games),
                gamesAfter: n.count(meta.games),
                before: span(format, meta.previous!.from, meta.previous!.to),
                after: span(format, meta.from, meta.to),
              })}
            </p>
            <p>{t('method.cause')}</p>
            <p>{t('method.touched')}</p>
          </>
        ) : null}
      </section>
    </article>
  );
}
