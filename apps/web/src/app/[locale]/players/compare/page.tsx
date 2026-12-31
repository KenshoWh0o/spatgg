import { Suspense, type CSSProperties } from 'react';
import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Icon } from '@/components/icons/Icon';
import { CompareForm } from '@/components/players/CompareForm';
import { GradeMark } from '@/components/players/GradeMark';
import { Hexagon } from '@/components/players/Hexagon';
import { HeroImage } from '@/components/stage/HeroImage';
import { Lit } from '@/components/stage/Lit';
import { PlaceTile } from '@/components/stage/PlaceTile';
import { Note } from '@/components/ui/Note';
import { PageHead } from '@/components/ui/PageHead';
import { Link } from '@/i18n/navigation';
import { numbers } from '@/lib/format';
import { parseEither, playerHref, type RiotId } from '@/lib/players/address';
import { profileView, reference, type AxisView, type ProfileView } from '@/lib/players/profile';
import { db } from '@/lib/players/server';
import { versus } from '@/lib/players/versus';
import { artView } from '@/lib/views';
import styles from './page.module.css';

type Props = PageProps<'/[locale]/players/compare'>;

const TAKE = 100;
/** Parties communes montrées d'emblée ; le reste se déplie. */
const FIRST = 8;
const same = (a: RiotId, b: RiotId) => `${a.name}#${a.tag}`.toLowerCase() === `${b.name}#${b.tag}`.toLowerCase();

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('compare');
  return { title: t('title'), description: t('description'), robots: { index: false } };
}

export default async function ComparePage(props: Props) {
  const t = await getTranslations('compare');
  const tp = await getTranslations('player');
  return (
    <div className={styles.page}>
      <Link href="/players" className={styles.back}>
        <Icon name="back" small />
        {tp('back')}
      </Link>
      <PageHead title={t('title')} className={styles.head} />
      <Suspense fallback={<CompareForm a="" b="" main />}>
        <Compare searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Compare({ searchParams }: Pick<Props, 'searchParams'>) {
  const params = await searchParams;
  const [a, b] = [parseEither(params.a), parseEither(params.b)];
  const text = (id: RiotId | null) => (id ? `${id.name}#${id.tag}` : '');
  const t = await getTranslations('compare');
  return (
    <>
      <CompareForm key={`${text(a)} ${text(b)}`} a={text(a)} b={text(b)} main />
      {a && b ? same(a, b) ? <p className={styles.quiet}>{t('same')}</p> : <Duel a={a} b={b} /> : <p className={styles.quiet}>{t('hint')}</p>}
    </>
  );
}

async function Duel({ a, b }: { a: RiotId; b: RiotId }) {
  const t = await getTranslations('compare');
  const tp = await getTranslations('player');
  const answers = await Promise.all([a, b].map((id) => db.profile(id, TAKE)));
  if (answers.some((answer) => !answer.ok)) {
    return (
      <div className={styles.quiet}>
        <p>{tp('baseDown')}.</p>
        <p>{tp('baseDownText')}</p>
      </div>
    );
  }
  const locale = await getLocale();
  const views = answers.map((answer) => (answer.ok && answer.data ? profileView(answer.data, locale) : null));
  const lacking = [a, b].filter((_, i) => !views[i]?.games.length);
  if (lacking.length) {
    return (
      <ul className={styles.lacking}>
        {lacking.map((id) => {
          const known = views[id === a ? 0 : 1] !== null;
          return (
            <li key={id.name}>
              <p>{t(known ? 'noGames' : 'unknown', { name: `${id.name}#${id.tag}` })}</p>
              {known ? null : <Link href={playerHref(id)}>{t('ask')}</Link>}
            </li>
          );
        })}
      </ul>
    );
  }
  return <Result views={views as [ProfileView, ProfileView]} />;
}

async function Result({ views }: { views: [ProfileView, ProfileView] }) {
  const t = await getTranslations('compare');
  const tp = await getTranslations('player');
  const tu = await getTranslations('ui');
  const locale = await getLocale();
  const format = await getFormatter();
  const n = numbers(locale);
  const [a, b] = views;
  const together = versus(a.games, b.games);
  const graded = views.every((view) => view.facts.n >= reference.minGames);

  /** `ranks` : le plus grand est devant ; absent pour ce qui décrit un style, pas un niveau. */
  type Row = { key: Parameters<typeof t>[0]; unit?: string; values: string[]; ranks?: number[]; axes?: AxisView[] };
  /** Deux valeurs écrites pareil sont à égalité, même si un chiffre caché les sépare. */
  const ahead = ({ values, ranks }: Row, i: 0 | 1) => !!ranks && values[0] !== values[1] && ranks[i] > ranks[1 - i];
  const row = (key: 'avg' | 'top4' | 'win' | 'games', read: (v: ProfileView) => number, write: (x: number) => string, sign: -1 | 0 | 1): Row => ({
    key: `rows.${key}`,
    values: views.map((v) => write(read(v))),
    ranks: sign ? views.map((v) => sign * read(v)) : undefined,
  });
  const short = (axis: AxisView, { facts }: ProfileView) => {
    if (axis.value === null) return '…';
    if (axis.axis === 'late') return n.short(facts.level);
    if (axis.axis === 'variety') return n.count(facts.comps);
    if (axis.axis === 'reroll') return n.short(facts.threeStars);
    return n.percent(axis.value);
  };
  const rows: Row[] = [
    row('avg', (v) => v.summary.avg ?? 8, n.place, -1),
    row('top4', (v) => v.summary.top4, n.percent, 1),
    row('win', (v) => v.summary.win, n.percent, 1),
    row('games', (v) => v.summary.n, n.count, 0),
    ...a.footprint
      .map((axis, i) => ({ axis: axis.axis, axes: views.map((v) => v.footprint[i]) }))
      // La régularité est déjà dite par la part de top 4.
      .filter(({ axis }) => axis !== 'steady')
      .map(({ axis, axes }): Row => ({
        key: `rows.${axis}`,
        unit: t(`units.${axis}`),
        values: axes.map((x, k) => short(x, views[k])),
        ranks: axis === 'variety' || axis === 'reroll' ? undefined : axes.map((x) => x.value ?? 0),
        axes,
      })),
  ];
  const average = rows[0];
  const level = average.values[0] === average.values[1];
  const games = together.games.map((g) => (
    <li key={g.id}>
      <Link href={`${playerHref(a)}/${g.id}`} prefetch={false}>
        <PlaceTile place={g.a} label={tu('pair', { name: a.name, value: tu('place', { place: g.a }) })} />
        <span>{format.dateTime(new Date(g.at), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span>
        <PlaceTile place={g.b} label={tu('pair', { name: b.name, value: tu('place', { place: g.b }) })} />
      </Link>
    </li>
  ));

  return (
    <article className={styles.result}>
      {/* Celui qui a la meilleure place moyenne est dans la lumière ; à égalité, les deux. */}
      <div className={styles.duel}>
        {views.map((view, i) => (
          <section key={view.name + view.tag} data-side={i} data-ahead={level || ahead(average, i as 0 | 1) || undefined}>
            <Lit className={styles.art} aria-hidden="true">
              {view.faces.slice(0, 1).map((id) => {
                const { art, focus } = artView(id);
                return <HeroImage key={id} src={art} size={512} priority style={{ '--fx': focus[0], '--fy': focus[1] } as CSSProperties} />;
              })}
            </Lit>
            <div>
              <h2>
                <Link href={playerHref(view)} prefetch={false}>
                  {view.name}
                  <span>#{view.tag}</span>
                </Link>
              </h2>
              <p>
                <strong>{average.values[i]}</strong> {t('average')}
              </p>
            </div>
          </section>
        ))}
      </div>

      <section className={styles.together}>
        <h2>{t('together')}</h2>
        {together.games.length ? (
          <>
            <p className={styles.quiet}>{t('score', { count: together.games.length, a: a.name, b: b.name, x: together.a, y: together.b })}</p>
            <span className={styles.rope} style={{ '--a': together.a / together.games.length } as CSSProperties} aria-hidden="true" />
            <ol>{games.slice(0, FIRST)}</ol>
            {games.length > FIRST ? (
              <details>
                <summary>{t('more', { count: games.length - FIRST })}</summary>
                <ol>{games.slice(FIRST)}</ol>
              </details>
            ) : null}
          </>
        ) : (
          <p className={styles.quiet}>{t('none')}</p>
        )}
      </section>

      <section className={styles.figures}>
        <h2>{t('figures')}</h2>
        <table>
          <thead className="sr-only">
            <tr>
              <th scope="col">{a.name}</th>
              <td />
              <th scope="col">{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((line) => {
              const { key, unit, values, axes } = line;
              const cell = (i: 0 | 1) => (
                <td data-better={ahead(line, i) || undefined}>
                  <span className={styles.value}>
                    {axes?.[i].grade ? <GradeMark grade={axes[i].grade} /> : null}
                    <b>{values[i]}</b>
                    {ahead(line, i) ? <span className="sr-only"> ({t('better')})</span> : null}
                  </span>
                </td>
              );
              return (
                <tr key={key}>
                  {cell(0)}
                  <th scope="row">
                    {t(key)}
                    {unit ? <span>{unit}</span> : null}
                  </th>
                  {cell(1)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className={styles.prints}>
        <h2>{t('footprints')}</h2>
        {graded ? (
          <>
            <p className={styles.quiet}>{t('footprintsText', { a: a.name, b: b.name })}</p>
            <Hexagon shapes={[a.footprint, b.footprint]} />
          </>
        ) : (
          <p className={styles.quiet}>{t('soon', { min: reference.minGames })}</p>
        )}
      </section>

      <Note title={tp('read')}>
        <p>{t('figuresText')}</p>
        {graded ? <p>{tp('footprintNote')}</p> : null}
      </Note>
    </article>
  );
}
