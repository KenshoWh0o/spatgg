import { cache, Suspense, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero } from '@/components/comp/SheetHero';
import { Icon } from '@/components/icons/Icon';
import { BoardStrip, TraitStrip } from '@/components/players/BoardStrip';
import { Footprint } from '@/components/players/Footprint';
import { FormCurve } from '@/components/players/FormCurve';
import { LastPlaces } from '@/components/players/LastPlaces';
import { MatchRow } from '@/components/players/MatchRow';
import { ProfileActions } from '@/components/players/ProfileActions';
import { RankCurve } from '@/components/players/RankCurve';
import { RememberPlayer } from '@/components/players/RememberPlayer';
import { ResultTable } from '@/components/players/ResultTable';
import { UnknownPlayer } from '@/components/players/UnknownPlayer';
import { EmptyStage } from '@/components/stage/EmptyStage';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { Portrait } from '@/components/stage/Portrait';
import { TraitMark } from '@/components/stage/TraitMark';
import controls from '@/components/ui/controls.module.css';
import { Note } from '@/components/ui/Note';
import { PhoneParts } from '@/components/ui/PhoneParts';
import { Link } from '@/i18n/navigation';
import { CARD } from '@/lib/cards/format';
import { numbers, span } from '@/lib/format';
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
/** Dernières places montrées sous le nom. */
const LAST = 20;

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

/** La forme de la page, le temps que la base réponde : rien ne se déplace quand le joueur arrive. */
const Waiting = () => (
  <div className={styles.sheet} data-sheet="" aria-busy="true">
    <div className={styles.shape} />
    <div className={styles.shape} />
    <div className={styles.shape} />
  </div>
);

async function Profile({ params, searchParams }: Props) {
  const { region, slug } = await params;
  if (region !== REGION) notFound();
  const t = await getTranslations('player');
  const id = parsePlayerSlug(slug);
  if (!id) return <UnknownPlayer id={null} similar={[]} />;
  const answer = await readPlayer(id.name, id.tag);
  if (!answer.ok) {
    return (
      <EmptyStage title={t('baseDown')} back={{ href: '/players', before: t('backBefore'), to: t('back') }}>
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

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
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
  const { summary, games, records } = view;
  const day = (at: number) => format.dateTime(new Date(at), { day: 'numeric', month: 'long' });
  const time = (at: number) => format.dateTime(new Date(at), { hour: '2-digit', minute: '2-digit' });
  const matchHref = (match: string) => `${href}/${match}`;
  const back = { href: '/players', before: t('backBefore'), to: t('back') };
  const actions = {
    ...id,
    places: games.slice(0, 5).map((g) => g.place),
    card: `/api/players/card?player=${encodeURIComponent(`${view.name}-${view.tag}`)}&locale=${locale}`,
  };

  const rank = view.ranks.at(-1);
  const rankName = rank && isRank(rank.tier) ? t(`ranks.${rank.tier}`) + (hasDivision(rank.tier) ? ` ${rank.division}` : '') : null;
  const rankLine =
    rank && rankName ? (
      <span className={styles.rank} data-rank={rank.tier.toLowerCase()}>
        {t('rank', { rank: rankName, lp: n.count(rank.lp) })}
      </span>
    ) : null;

  const known = [
    games.length ? t('known', { count: view.total, span: span(format, games.at(-1)!.at, games[0].at) }) : null,
    view.refreshedAt ? t('refreshed', { date: day(view.refreshedAt) }) : null,
  ]
    .filter(Boolean)
    .join(', ');
  const badge = (b: Badge) => {
    if ('count' in b) return { key: b.key, name: t(`badges.${b.key}`, { count: b.count }), fact: t('badges.streakFact') };
    return {
      key: b.key,
      name: b.key === 'main' ? t('badges.main', { unit: unitView(b.unit, locale).name }) : t(`badges.${b.key}`),
      fact: t(`badges.${b.key}Fact`, { share: n.percent(b.share) }),
    };
  };
  const badges = view.badges.map(badge);
  const shown = games.slice(0, count);
  const recordRows = [
    records.top4 && { key: 'top4' as const, value: n.count(records.top4.count), id: records.top4.id },
    records.wins && { key: 'wins' as const, value: n.count(records.wins.count), id: records.wins.id },
    records.fastest && {
      key: 'fastest' as const,
      value: t('records.minutes', { minutes: Math.round(records.fastest.seconds / 60) }),
      id: records.fastest.id,
    },
    records.value && { key: 'value' as const, value: t('records.gold', { gold: n.count(records.value.gold) }), id: records.value.id },
  ].filter((r) => r !== null);
  const graded = view.facts.n >= reference.minGames;

  const gamesPart = (
    <section aria-labelledby="parties">
      <div className={styles.head}>
        <h2 id="parties">{t('titles.games')}</h2>
        <p>{known}</p>
      </div>
      {games.length ? null : <p className={styles.quiet}>{t('noGames')}</p>}
      {sessions(shown, (at) => format.dateTime(new Date(at), { weekday: 'long', day: 'numeric', month: 'long' })).map((session) => (
        <section key={session.games[0].id} className={styles.session}>
          <div className={styles.day}>
            <h3>{session.day}</h3>
            <p>{t('session', { count: session.games.length, avg: n.place(session.avg) })}</p>
          </div>
          <ol>
            {session.games.map((g) => {
              const comp = g.comp ? (
                <>
                  {g.comp.lead} <span>{g.comp.trait}</span>
                </>
              ) : (
                t('noComp')
              );
              return (
                <MatchRow key={g.id} id={g.id} href={matchHref(g.id)} player={`${view.name}-${view.tag}`} place={g.place}>
                  <PlaceTile place={g.place} label={tu('place', { place: g.place })} />
                  <div className={styles.game}>
                    {/* Au téléphone, toucher la ligne déplie la partie, où que l'on touche : le nom n'y est pas un lien. */}
                    <span className={`${styles.comp} ${g.comp ? styles.phone : ''}`}>{comp}</span>
                    {g.comp ? (
                      <Link href={`/meta/${g.comp.id}`} prefetch={false} className={`${styles.comp} ${styles.wide}`}>
                        {comp}
                      </Link>
                    ) : null}
                    <p>
                      <span className={styles.wide}>{time(g.at)}, </span>
                      {t(g.place === 1 ? 'gameWon' : 'gameMeta', { level: g.level, round: g.round })}
                    </p>
                  </div>
                  <BoardStrip units={g.units} short />
                  <TraitStrip traits={g.traits} />
                </MatchRow>
              );
            })}
          </ol>
        </section>
      ))}
      {games.length > shown.length ? (
        <Link href={{ pathname: href, query: { games: count + STEP } }} scroll={false} prefetch={false} className={`${controls.button} ${styles.next}`}>
          {t('moreGames', { count: Math.min(STEP, games.length - shown.length) })}
        </Link>
      ) : null}
      <p className={`${styles.known} ${styles.phone}`}>{known}</p>
    </section>
  );

  const compsPart = (
    <Section id="compos" title={t('titles.comps')}>
      {view.comps.length ? (
        <ResultTable
          kind="comp"
          rows={view.comps.map((c) => ({
            id: c.id,
            href: `/meta/${c.id}`,
            picture: <Portrait unit={c.carry} size="sm" named={false} />,
            name: `${c.lead} ${c.trait ?? ''}`.trim(),
            n: c.n,
            avg: c.avg,
            everyone: c.meta,
          }))}
        />
      ) : (
        <p className={styles.quiet}>{t('noComps')}</p>
      )}
    </Section>
  );

  const elementsPart = view.units.length ? (
    <div className={styles.elements}>
      <Section id="champions" title={t('titles.units')}>
        <ResultTable
          kind="units"
          rows={view.units.map((x) => ({
            ...x,
            id: x.unit.id,
            href: unitHref(x.unit.id),
            picture: <Portrait unit={x.unit} size="sm" named={false} />,
            name: x.unit.name,
            everyone: x.meta,
          }))}
        />
      </Section>
      <Section id="objets" title={t('titles.items')}>
        <ResultTable
          kind="items"
          rows={view.items.map((x) => ({
            ...x,
            id: x.item.id,
            href: itemHref(x.item.id),
            picture: <ItemIcon item={x.item} named={false} />,
            name: x.item.name,
            everyone: x.meta,
          }))}
        />
      </Section>
      <Section id="traits" title={t('titles.traits')}>
        <ResultTable
          kind="traits"
          rows={view.traits.map((x) => ({
            ...x,
            id: x.trait.id,
            href: traitHref(x.trait.id),
            picture: <TraitMark trait={x.trait} style={0} size="lg" named={false} />,
            name: x.trait.name,
            everyone: x.meta,
          }))}
        />
      </Section>
    </div>
  ) : null;

  const stylePart = (
    <>
      <Section id="style" title={t('titles.style')}>
        {badges.length ? (
          <ul className={`${styles.badges} ${styles.phone}`} aria-label={t('badges.label')}>
            {badges.map((b) => (
              <li key={b.key}>
                <strong>{b.name}</strong> {b.fact}
              </li>
            ))}
          </ul>
        ) : null}
        <Footprint axes={view.footprint} facts={view.facts} />
        {graded ? null : <p className={styles.quiet}>{t('footprintSoon', { min: reference.minGames, count: view.facts.n })}</p>}
      </Section>
      {games.length ? (
        <>
          <Section id="forme" title={t('titles.form')}>
            <FormCurve
              games={games.map((g) => ({ place: g.place, comp: g.comp ? `${g.comp.lead} ${g.comp.trait ?? ''}`.trim() : null, when: day(g.at) }))}
            />
          </Section>
          <Section id="places" title={t('titles.places')}>
            <Equalizer places={summary.places} size="lg" />
          </Section>
        </>
      ) : null}
    </>
  );

  const pastPart = (
    <div className={styles.past}>
      <Section id="rang" title={t('titles.rank')}>
        {rank && rankLine ? (
          <p className={styles.now}>
            {rankLine}
            <span>{t('rankRecord', { top4: rank.wins, games: rank.wins + rank.losses })}</span>
          </p>
        ) : null}
        {view.ranks.length > 1 ? (
          <RankCurve entries={view.ranks} />
        ) : (
          <p className={styles.quiet}>{t(view.ranks.length ? 'rankOne' : 'rankNone')}</p>
        )}
      </Section>
      {recordRows.length ? (
        <Section id="records" title={t('titles.records')}>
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
  );

  return (
    <article className={styles.sheet} data-sheet="">
      <RememberPlayer {...id} places={actions.places} />
      <SheetBar name={view.name} back={back} />
      <SheetHero
        arts={view.faces.slice(0, 1).map(artView)}
        back={back}
        tools={<ProfileActions {...actions} knobs />}
        title={
          <span className={styles.name}>
            {view.name}
            <span>#{view.tag}</span>
          </span>
        }
        sub={rankLine}
      >
        <Figures className={styles.figures}>
          <Figure value={summary.avg === null ? '…' : n.place(summary.avg)} label={t('table.mine').toLowerCase()} />
          <Figure value={n.percent(summary.top4)} label={tu('top4')} />
          <Figure value={n.percent(summary.win)} label={tu('win')} />
          <Figure value={n.count(summary.n)} label={t('table.games').toLowerCase()} />
        </Figures>
        <ProfileActions {...actions} />
      </SheetHero>
      <div className={styles.recent}>
        <LastPlaces places={games.slice(0, LAST).map((g) => g.place)} />
        {badges.length ? (
          <ul className={`${styles.tags} ${styles.wide}`} aria-label={t('badges.label')}>
            {badges.map((b) => (
              <li key={b.key} data-tip={`text:${tu('pair', { name: b.name, value: b.fact })}.`}>
                {b.name}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <PhoneParts
        label={t('sections.label')}
        className={styles.parts}
        parts={[
          { key: 'games', label: t('sections.games'), content: gamesPart },
          { key: 'comps', label: t('sections.comps'), content: compsPart },
          { key: 'style', label: t('sections.style'), content: stylePart },
          { key: 'style', label: t('sections.style'), content: pastPart },
          ...(elementsPart ? [{ key: 'comps', label: t('sections.comps'), content: elementsPart }] : []),
        ]}
      />
      <Note title={t('read')}>
        <p>{t('limits')}</p>
        {graded ? (
          <>
            <p>{t('footprintText', { n: view.facts.n, players: n.count(reference.players) })}</p>
            <p>{t('footprintNote')}</p>
          </>
        ) : null}
      </Note>
    </article>
  );
}
