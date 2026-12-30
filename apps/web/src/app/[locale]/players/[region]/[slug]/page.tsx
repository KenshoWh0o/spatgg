import { cache, Suspense, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { BoardStrip, TraitStrip } from '@/components/players/BoardStrip';
import { FollowButton } from '@/components/players/FollowButton';
import { Footprint } from '@/components/players/Footprint';
import { FormWall } from '@/components/players/FormWall';
import { MatchRow } from '@/components/players/MatchRow';
import { RankCurve } from '@/components/players/RankCurve';
import { RefreshButton } from '@/components/players/RefreshButton';
import { RememberPlayer } from '@/components/players/RememberPlayer';
import { ResultTable } from '@/components/players/ResultTable';
import { ShareButtons } from '@/components/players/ShareButtons';
import { UnknownPlayer } from '@/components/players/UnknownPlayer';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { Portrait } from '@/components/stage/Portrait';
import { EmptyStage } from '@/components/stage/EmptyStage';
import { StageArt } from '@/components/stage/StageArt';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { JumpNav } from '@/components/ui/JumpNav';
import { Tabs } from '@/components/ui/Tabs';
import { Link } from '@/i18n/navigation';
import { CARD } from '@/lib/cards/format';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import { parsePlayerSlug, playerHref, REGION, type RiotId } from '@/lib/players/address';
import type { Badge } from '@/lib/players/badges';
import { profileView, reference, type ProfileView } from '@/lib/players/profile';
import { hasDivision, isRank } from '@/lib/players/rank';
import { sessions } from '@/lib/players/series';
import { db } from '@/lib/players/server';
import { itemHref, traitHref, unitHref } from '@/lib/slugs';
import { artView, unitView } from '@/lib/views';
import styles from './page.module.css';

type Props = PageProps<'/[locale]/players/[region]/[slug]'>;

/** Parties lues pour les chiffres, et parties montrées par page. */
const TAKE = 100;
const STEP = 20;

const readPlayer = cache((name: string, tag: string) => db.profile({ name, tag }, TAKE));

/** Un joueur n'a pas demandé cette page : elle reste hors des moteurs de recherche. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const t = await getTranslations('player');
  const id = parsePlayerSlug(slug);
  if (!id) return { robots: { index: false } };
  const card = `/api/players/card?player=${encodeURIComponent(`${id.name}-${id.tag}`)}&locale=${locale}`;
  return {
    title: `${id.name}#${id.tag}`,
    description: t('description', id),
    robots: { index: false },
    openGraph: { images: [{ url: card, ...CARD }] },
  };
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Waiting />}>
      <Profile {...props} />
    </Suspense>
  );
}

/** Le mur éteint, le temps que la base réponde. */
function Waiting() {
  return (
    <div className={styles.profile} aria-busy="true">
      <div className={styles.scene} />
      <FormWall games={[]} />
    </div>
  );
}

async function Profile({ params, searchParams }: Props) {
  const { region, slug } = await params;
  if (region !== REGION) notFound();
  const t = await getTranslations('player');
  const id = parsePlayerSlug(slug);
  if (!id) return <UnknownPlayer id={null} similar={[]} />;
  const answer = await readPlayer(id.name, id.tag);
  if (!answer.ok) {
    return (
      <EmptyStage>
        <h1>{t('baseDown')}</h1>
        <p>{t('baseDownText')}</p>
        {/* Un vrai lien : la page se recharge en entier. */}
        <a href="" className={controls.button}>
          <Icon name="refresh" small />
          {t('retry')}
        </a>
      </EmptyStage>
    );
  }
  if (!answer.data) {
    const similar = await db.search(id.name);
    return <UnknownPlayer id={id} similar={similar.ok ? similar.data : []} />;
  }
  const wanted = Number((await searchParams).games);
  const count = Number.isInteger(wanted) ? Math.min(Math.max(wanted, STEP), TAKE) : STEP;
  return <Sheet view={profileView(answer.data, await getLocale())} count={count} />;
}

function Section({ id, title, text, children }: { id: string; title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-titre`}>
      <h2 id={`${id}-titre`}>{title}</h2>
      {text ? <p className={styles.quiet}>{text}</p> : null}
      {children}
    </section>
  );
}

async function Badges({ badges }: { badges: Badge[] }) {
  const t = await getTranslations('player.badges');
  const locale = await getLocale();
  const n = numbers(locale);
  if (!badges.length) return null;
  return (
    <ul className={styles.badges} aria-label={t('label')}>
      {badges.map((badge) => {
        if ('count' in badge) return <li key={badge.key}>{t(badge.key, { count: badge.count })}</li>;
        const share = n.percent(badge.share);
        return (
          <li key={badge.key}>
            {badge.key === 'main' ? t('main', { unit: unitView(badge.unit, locale).name }) : t(badge.key)}
            <span>{t.rich(`${badge.key}Fact`, { share, more: (chunks) => <i>{chunks}</i> })}</span>
          </li>
        );
      })}
    </ul>
  );
}

async function Sheet({ view, count }: { view: ProfileView; count: number }) {
  const t = await getTranslations('player');
  const tu = await getTranslations('ui');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const id: RiotId = { name: view.name, tag: view.tag };
  const href = playerHref(id);
  const { summary, games } = view;
  const day = (at: number) => format.dateTime(new Date(at), { day: 'numeric', month: 'long' });
  const time = (at: number) => format.dateTime(new Date(at), { hour: '2-digit', minute: '2-digit' });
  const matchHref = (match: string) => `${href}/${match}`;
  const card = `/api/players/card?player=${encodeURIComponent(`${view.name}-${view.tag}`)}&locale=${locale}`;
  const rank = view.ranks.at(-1);
  const rankName = rank && isRank(rank.tier) ? t(`ranks.${rank.tier}`) + (hasDivision(rank.tier) ? ` ${rank.division}` : '') : null;
  const span = games.length ? format.dateTimeRange(new Date(games.at(-1)!.at), new Date(games[0].at), { day: 'numeric', month: 'long' }) : null;
  const shown = games.slice(0, count);
  const { records } = view;
  const minutes = (seconds: number) => t('records.minutes', { minutes: Math.round(seconds / 60) });
  const recordRows = [
    records.top4 && { key: 'top4' as const, value: n.count(records.top4.count), id: records.top4.id },
    records.wins && { key: 'wins' as const, value: n.count(records.wins.count), id: records.wins.id },
    records.fastest && { key: 'fastest' as const, value: minutes(records.fastest.seconds), id: records.fastest.id },
    records.value && { key: 'value' as const, value: t('records.gold', { gold: n.count(records.value.gold) }), id: records.value.id },
  ].filter((r) => r !== null);

  return (
    <article className={styles.profile}>
      <RememberPlayer {...id} places={games.slice(0, 5).map((g) => g.place)} />
      <header className={styles.hero}>
        <div className={styles.scene}>
          {view.faces.length ? <StageArt arts={view.faces.map(artView)} className={styles.art} /> : null}
          <Link href="/players" className={styles.back}>
            <Icon name="back" small />
            {t('back')}
          </Link>
          <div className={styles.heading}>
            <h1 className={styles.name}>
              {view.name}
              <span>#{view.tag}</span>
            </h1>
            {rank && rankName ? (
              <p className={styles.rank} data-rank={rank.tier.toLowerCase()}>
                <strong>{t('rank', { rank: rankName, lp: n.count(rank.lp) })}</strong>
                <span>{t('rankRecord', { top4: rank.wins, games: rank.wins + rank.losses })}</span>
              </p>
            ) : null}
          </div>
        </div>
        <Badges badges={view.badges} />
        <div className={styles.summary}>
          <Figures className={styles.figures}>
            <Figure
              size="xl"
              tier={summary.avg !== null && summary.n >= 5 ? averageTier(summary.avg) : undefined}
              value={summary.avg === null ? '…' : n.place(summary.avg)}
              label={tu('avg')}
            />
            <Figure size="lg" value={n.percent(summary.top4)} label={tu('top4')} />
            <Figure size="lg" value={n.percent(summary.win)} label={tu('win')} />
            <Figure size="lg" value={n.count(summary.n)} label={t('table.games').toLowerCase()} />
          </Figures>
          <div className={styles.actions}>
            <RefreshButton {...id} />
            <FollowButton {...id} places={games.slice(0, 5).map((g) => g.place)} />
            <Link href={{ pathname: '/players/compare', query: { a: `${id.name}-${id.tag}` } }} prefetch={false} className={controls.button}>
              <Icon name="players" small />
              {t('compare')}
            </Link>
            <ShareButtons title={`${view.name}#${view.tag}`} card={card} file={`spatgg-${view.name}-${view.tag}.jpg`} />
          </div>
        </div>
        <p className={styles.quiet}>
          {span ? t('known', { count: view.total, span }) : null}
          {view.refreshedAt ? `, ${t('refreshed', { date: day(view.refreshedAt) })}` : null}
        </p>
      </header>

      <JumpNav
        label={t('sections.label')}
        className={styles.jump}
        items={[
          'form' as const,
          'games' as const,
          'footprint' as const,
          ...(view.comps.length ? (['comps'] as const) : []),
          ...(view.units.length ? (['elements'] as const) : []),
          'rank' as const,
          ...(recordRows.length ? (['records'] as const) : []),
        ].map((key) => ({ id: key, label: t(`sections.${key}`) }))}
      />

      <div className={styles.screens}>
        <Section id="places" title={t('placesTitle')}>
          <Equalizer places={summary.places} size="lg" />
        </Section>
        <Section id="form" title={t('formTitle')}>
          <FormWall
            games={games.map((g) => ({
              id: g.id,
              place: g.place,
              comp: g.comp ? `${g.comp.lead} ${g.comp.trait ?? ''}`.trim() : null,
              when: day(g.at),
              href: matchHref(g.id),
            }))}
          />
        </Section>
      </div>

      <div className={styles.columns}>
        <Section id="games" title={t('gamesTitle')}>
          {sessions(shown).map((session) => (
            <section key={session.games[0].id} className={styles.session}>
              <header>
                <h3>{format.dateTime(new Date(session.games[0].at), { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                <p>{t('session', { count: session.games.length, avg: n.place(session.avg) })}</p>
              </header>
              <ol>
                {session.games.map((g) => (
                  <MatchRow key={g.id} id={g.id} href={matchHref(g.id)} player={`${view.name}-${view.tag}`} place={g.place}>
                    <PlaceTile place={g.place} size="lg" label={tu('place', { place: g.place })} />
                    <div className={styles.game}>
                      {g.comp ? (
                        <Link href={`/meta/${g.comp.id}`} prefetch={false}>
                          {g.comp.lead} <span>{g.comp.trait}</span>
                        </Link>
                      ) : (
                        <span>{t('noComp')}</span>
                      )}
                      <p>{t(g.place === 1 ? 'gameWon' : 'gameMeta', { time: time(g.at), level: g.level, round: g.round })}</p>
                    </div>
                    <BoardStrip units={g.units} />
                    <TraitStrip traits={g.traits} />
                  </MatchRow>
                ))}
              </ol>
            </section>
          ))}
          {games.length > shown.length ? (
            <Link
              href={{ pathname: href, query: { games: count + STEP } }}
              scroll={false}
              prefetch={false}
              className={`${controls.button} ${styles.more}`}
            >
              {t('moreGames', { count: Math.min(STEP, games.length - shown.length) })}
            </Link>
          ) : null}
          <p className={styles.note}>{t('limits')}</p>
        </Section>

        <div className={styles.side}>
          <Section
            id="footprint"
            title={t('footprintTitle')}
            text={
              view.facts.n >= reference.minGames
                ? t('footprintText', { n: view.facts.n, players: n.count(reference.players) })
                : t('footprintSoon', { min: reference.minGames, count: view.facts.n })
            }
          >
            <Footprint axes={view.footprint} facts={view.facts} />
            {view.facts.n >= reference.minGames ? <p className={styles.note}>{t('footprintNote')}</p> : null}
          </Section>

          {view.comps.length ? (
            <Section id="comps" title={t('compsTitle')}>
              <ResultTable
                kind="comp"
                rows={view.comps.map((c) => ({
                  id: c.id,
                  href: `/meta/${c.id}`,
                  picture: <Portrait unit={c.carry} size="sm" named={false} />,
                  name: (
                    <>
                      {c.lead} <span>{c.trait}</span>
                    </>
                  ),
                  n: c.n,
                  avg: c.avg,
                  everyone: c.meta,
                }))}
              />
            </Section>
          ) : null}

          {view.units.length ? (
            <Section id="elements" title={t('elementsTitle')}>
              <Tabs
                label={t('elementsTitle')}
                className={styles.tabs}
                items={[
                  {
                    key: 'units',
                    label: t('elements.units'),
                    panel: (
                      <ResultTable
                        kind="units"
                        rows={view.units.map((x) => ({
                          id: x.unit.id,
                          href: unitHref(x.unit.id),
                          picture: <Portrait unit={x.unit} size="sm" named={false} />,
                          name: x.unit.name,
                          n: x.n,
                          avg: x.avg,
                          everyone: x.meta,
                        }))}
                      />
                    ),
                  },
                  {
                    key: 'items',
                    label: t('elements.items'),
                    panel: (
                      <ResultTable
                        kind="items"
                        rows={view.items.map((x) => ({
                          id: x.item.id,
                          href: itemHref(x.item.id),
                          picture: <ItemIcon item={x.item} named={false} />,
                          name: x.item.name,
                          n: x.n,
                          avg: x.avg,
                          everyone: x.meta,
                        }))}
                      />
                    ),
                  },
                  {
                    key: 'traits',
                    label: t('elements.traits'),
                    panel: (
                      <ResultTable
                        kind="traits"
                        rows={view.traits.map((x) => ({
                          id: x.trait.id,
                          href: traitHref(x.trait.id),
                          picture: <TraitMark trait={x.trait} style={0} named={false} />,
                          name: x.trait.name,
                          n: x.n,
                          avg: x.avg,
                          everyone: x.meta,
                        }))}
                      />
                    ),
                  },
                ]}
              />
            </Section>
          ) : null}

          <Section id="rank" title={t('rankTitle')} text={view.ranks.length === 0 ? t('rankNone') : view.ranks.length === 1 ? t('rankOne') : undefined}>
            {view.ranks.length > 1 ? <RankCurve entries={view.ranks} /> : null}
          </Section>

          {recordRows.length ? (
            <Section id="records" title={t('recordsTitle')}>
              <dl className={styles.records}>
                {recordRows.map((r) => (
                  <div key={r.key}>
                    <dt>{t(`records.${r.key}`)}</dt>
                    <dd>
                      <Link href={matchHref(r.id)} prefetch={false}>
                        {r.value}
                      </Link>
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>
          ) : null}
        </div>
      </div>
    </article>
  );
}
