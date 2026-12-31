import type { Metadata } from 'next';
import { Fragment, type ReactNode } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { BoardPart } from '@/components/comp/BoardPart';
import { ComponentsPart } from '@/components/comp/ComponentsPart';
import { ItemsPart } from '@/components/comp/ItemsPart';
import { LightProvider } from '@/components/comp/Light';
import { Neighbours, Rank } from '@/components/comp/Neighbours';
import { PinButton } from '@/components/comp/PinButton';
import { Sheet, SheetCopy } from '@/components/comp/Sheet';
import part from '@/components/comp/Sheet.module.css';
import { SheetBar } from '@/components/comp/SheetBar';
import { SheetHero } from '@/components/comp/SheetHero';
import { ChangeList } from '@/components/patch/ChangeList';
import { AverageRows } from '@/components/stage/AverageRows';
import { Delta } from '@/components/stage/Avg';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Moved } from '@/components/stage/Moved';
import { Portrait } from '@/components/stage/Portrait';
import { TierMark } from '@/components/stage/TierMark';
import { Fold } from '@/components/ui/Fold';
import { Note } from '@/components/ui/Note';
import { Link } from '@/i18n/navigation';
import { CARD } from '@/lib/cards/format';
import { compSheet } from '@/lib/comp-sheet';
import { compById, compNames, comps, missingCodes, ranking, stats, statsVisible } from '@/lib/comps';
import { lowerFirst, numbers, span } from '@/lib/format';
import { rollHref } from '@/lib/reroll-data';
import { unitHref } from '@/lib/slugs';
import styles from './page.module.css';

/** Toutes les fiches sont construites au build ; une adresse inconnue donne une vraie page 404. */
export function generateStaticParams() {
  return comps.map((comp) => ({ compo: comp.id }));
}

/**
 * La page se lit d'un bloc : une coquille vide le temps du chargement n'apprendrait rien, et l'adresse inconnue doit
 * rester une vraie 404. Le lien la prépare dès qu'on le vise (i18n/Link).
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<'/[locale]/meta/[compo]'>): Promise<Metadata> {
  const { compo } = await params;
  const comp = compById.get(compo);
  if (!comp) return {};
  const locale = await getLocale();
  const t = await getTranslations('comp');
  const { full } = compNames(comp, locale);
  return {
    title: full,
    description: t('description', { name: full, patch: stats.meta.patch, avg: numbers(locale).place(comp.avg) }),
    openGraph: { images: [{ url: `/api/comps/card/${comp.id}?locale=${locale}`, ...CARD }] },
  };
}

/**
 * Fiche d'une compo, dans l'ordre des décisions d'une partie. Le plateau, la montée, les objets et les composants
 * tiennent sur le premier écran d'un ordinateur ; ce qui se lit après la partie est dessous, replié au téléphone.
 */
export default async function Page({ params }: PageProps<'/[locale]/meta/[compo]'>) {
  const { compo } = await params;
  const comp = compById.get(compo);
  if (!comp || !statsVisible) notFound();
  const locale = await getLocale();
  const t = await getTranslations('comp');
  const tm = await getTranslations('metaPage');
  const tu = await getTranslations('ui');
  const ts = await getTranslations('styles');
  const format = await getFormatter();
  const n = numbers(locale);
  const sheet = compSheet(comp, locale);
  const { names, plan, reroll, trend } = sheet;
  const { previous } = comp;
  const { patch } = stats.meta;
  const before = stats.meta.previous?.patch ?? '';
  const both = previous && trend ? { before: n.place(previous.avg), after: n.place(comp.avg), from: before, to: patch } : null;
  const way = trend?.way === 'steady' ? null : trend?.way;
  const moved = both && way ? { way, text: tm(way === 'up' ? 'trendUp' : 'trendDown', { patch: before, before: both.before, now: both.after }) } : null;
  const margin = t('read.margin', { avg: n.place(comp.avg), margin: n.place(comp.margin) });
  const total = comp.places.reduce((sum, count) => sum + count, 0);
  const goal = reroll?.target === 9 ? 3 : 2;
  const back = { href: '/meta', before: t('backBefore'), to: t('backTo'), kept: true };
  const label = (text: string, tip: string) => <span data-tip={`text:${tip}`}>{text}</span>;

  // Ce que les blocs repliés disent d'eux-mêmes, au téléphone.
  const [miss] = sheet.misses;
  const levers = [
    { title: t('betterTitle'), list: sheet.levers.filter((l) => l.delta < 0) },
    { title: t('worseTitle'), list: sheet.levers.filter((l) => l.delta > 0).reverse() },
  ].filter((group) => group.list.length);
  const crowd = comp.contested.map((c) => t('contested', { players: c.players, avg: n.place(c.avg) }));

  return (
    <article className={styles.sheet} data-sheet="">
      <Sheet boards={sheet.boards} main={sheet.mainBoard} missing={missingCodes(comp, locale)}>
        <SheetBar tier={comp.tier} name={names.full} back={back} action={<SheetCopy />} />
        <SheetHero
          arts={sheet.arts}
          back={back}
          tools={
            <>
              <Neighbours id={comp.id} ranking={ranking} names={Object.fromEntries(comps.map((c) => [c.id, compNames(c, locale).full]))} />
              <span className={styles.phone}>
                <PinButton id={comp.id} name={names.full} knob />
              </span>
            </>
          }
          mark={<TierMark tier={comp.tier} size="lg" />}
          title={
            <span className={styles.name} data-comp-name="">
              {names.lead} <span>{names.trait}</span>
            </span>
          }
          sub={
            <>
              <span className={styles.wide}>{t('rollAt', { style: ts(sheet.style), level: plan.rolldown })}</span>
              <span className={styles.phone}>
                {ts(sheet.style)}, <Rank id={comp.id} ranking={ranking} />
              </span>
            </>
          }
        >
          <Figures className={styles.figures}>
            <Figure
              value={
                <>
                  {moved ? <Moved {...moved} /> : null}
                  {n.place(comp.avg)}
                </>
              }
              label={label(tm('units.place'), margin)}
            />
            <Figure value={n.percent(comp.top4)} label={label(tu('top4'), tm('hints.top4'))} />
            <Figure value={n.percent(comp.win)} label={label(tu('win'), tm('hints.win'))} />
            <Figure value={n.percent(comp.pick)} label={label(t('played'), tm('hints.pick'))} />
          </Figures>
          <div className={`${styles.actions} ${styles.wide}`}>
            <SheetCopy main />
            <PinButton id={comp.id} name={names.full} />
          </div>
        </SheetHero>

        <LightProvider>
          <div className={styles.cols}>
            <div className={styles.how}>
              <BoardPart plan={plan} odds={sheet.odds} />
              <p className={styles.advice}>
                {t(`notes.${plan.note}`)}{' '}
                {reroll ? (
                  <>
                    {t('cost', {
                      owned: reroll.owned,
                      level: reroll.level,
                      name: names.lead,
                      stars: goal,
                      alone: n.count(reroll.alone),
                      shared: n.count(reroll.shared),
                      taken: reroll.taken,
                    })}{' '}
                    <Link href={rollHref({ unit: reroll.unit, level: reroll.level, goal, owned: reroll.owned })}>{t('costLink')}</Link>
                  </>
                ) : null}
              </p>
            </div>
            <div className={styles.what}>
              <ItemsPart carriers={sheet.carriers} />
              <ComponentsPart components={sheet.components} carriers={sheet.carriers} />
              {sheet.early.length ? (
                <section aria-labelledby="debut">
                  <div className={part.head}>
                    <h2 id="debut">{t('startTitle')}</h2>
                    <p className={part.hint}>{t('startHint')}</p>
                  </div>
                  <ul className={styles.early}>
                    {sheet.early.map((unit) => (
                      <li key={unit.id}>
                        <Link href={unitHref(unit.id)}>
                          <Portrait unit={unit} named={false} />
                          {unit.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          </div>
        </LightProvider>
      </Sheet>

      <div className={styles.more}>
        <Fold
          title={t('missTitle')}
          summary={
            miss
              ? t('missSummary', {
                  unit: miss.unit.name,
                  low: miss.stars[0].star,
                  before: n.place(miss.stars[0].avg),
                  after: n.place(miss.stars.at(-1)!.avg),
                })
              : t('finalTitle')
          }
        >
          {sheet.misses.map((m) => (
            <Lines key={m.unit.id}>
              {m.stars.map((s) => (
                <Line
                  key={s.star}
                  icon={<Portrait unit={m.unit} stars={s.star} named={false} />}
                  name={t('missLine', { unit: m.unit.name, stars: s.star })}
                  detail={t('missRow', { share: n.percent(s.share) })}
                  value={n.place(s.avg)}
                />
              ))}
            </Lines>
          ))}
          <h3 className={styles.sub}>{t('finalTitle')}</h3>
          <AverageRows rows={sheet.levels.map((l) => ({ key: String(l.level), label: tu('level', { level: l.level }), avg: l.avg, share: l.share }))} />
        </Fold>

        {levers.length ? (
          <Fold
            title={levers[0].title}
            summary={levers[0].list
              .slice(0, 2)
              .map((l) => `${l.unit?.name ?? l.item?.name} ${n.signed(l.delta)}`)
              .join(', ')}
          >
            {levers.map((group, i) => (
              <Fragment key={group.title}>
                {i ? <h3 className={styles.sub}>{group.title}</h3> : null}
                <Lines label={group.title}>
                  {group.list.map((lever) => (
                    <Line
                      key={`${lever.unit?.id} ${lever.item?.id} ${lever.holder?.id}`}
                      icon={
                        lever.unit ? <Portrait unit={lever.unit} named={false} /> : <ItemIcon item={lever.item!} size="lg" named={false} />
                      }
                      name={lever.unit?.name ?? lever.item?.name}
                      detail={[lever.holder ? t('leverOn', { name: lever.holder.name }) : null, t('leverRate', { rate: n.percent(lever.rate) })]
                        .filter(Boolean)
                        .join(', ')}
                      value={<Delta value={lever.delta} />}
                      margin={tu('margin', { margin: n.place(lever.margin) })}
                    />
                  ))}
                </Lines>
              </Fragment>
            ))}
          </Fold>
        ) : null}

        <Fold title={t('contestTitle')} summary={crowd.map((text, i) => (i ? lowerFirst(text) : text)).join(', ')}>
          <ul className={styles.crowd}>
            {comp.contested.map((c) => (
              <li key={c.players}>
                <strong>{n.place(c.avg)}</strong>
                <span>{t('contestRow', { players: c.players })}</span>
                <small>{tu('boards', { count: c.n })}</small>
              </li>
            ))}
          </ul>
          <h3 className={styles.sub}>{t('pivotTitle')}</h3>
          {sheet.pivots.length ? (
            <Lines>
              {sheet.pivots.map((p) => (
                <Line
                  key={p.comp.id}
                  icon={<Portrait unit={p.unit} named={false} tip={false} />}
                  name={<Link href={`/meta/${p.comp.id}`}>{p.names.full}</Link>}
                  detail={p.shared.length ? t('pivotKeep', { units: format.list(p.shared.map((u) => u.name), { type: 'unit' }) }) : null}
                  mark={<TierMark tier={p.comp.tier} />}
                  value={n.place(p.comp.avg)}
                />
              ))}
            </Lines>
          ) : (
            <p>{t('pivotNone')}</p>
          )}
        </Fold>

        <Fold
          title={t('placesTitle')}
          summary={t.rich('placesSummary', {
            first: n.percent(comp.places[0] / total),
            last: n.percent(comp.places[7] / total),
            sup: (text) => <sup>{text}</sup>,
          })}
        >
          <Equalizer places={comp.places} size="lg" />
        </Fold>

        <Fold title={t('patchTitle', { patch })} summary={both ? t('patchBoth', both) : t('patchNew', { from: before })}>
          <p>
            {previous && both ? (
              <>
                {t('patchAvg', both)} {way ? '' : `${t('patchSteady')} `}
                {t('patchPick', { before: n.percent(previous.pick), after: n.percent(comp.pick), from: before, to: patch })}
              </>
            ) : (
              t('patchNew', { from: before })
            )}
          </p>
          {sheet.changes.length ? <ChangeList changes={sheet.changes} /> : <p>{t('patchNone')}</p>}
        </Fold>
      </div>

      <Note title={t('read.title')}>
        <p>{t('boardNote')}</p>
        <p>{margin}</p>
        <p>{t('read.trios')}</p>
        <p>{t('read.solo')}</p>
        <p>{t('read.components')}</p>
        <p>{t('levelsNote')}</p>
        <p>
          {t('read.misses')} {t('finalText')}
        </p>
        <p>{t('read.levers')}</p>
        <p>
          {t('sample', { boards: n.count(comp.n), games: n.count(stats.meta.games), dates: span(format, stats.meta.from, stats.meta.to) })}{' '}
          {t('patchMid', { date: format.dateTime(new Date(stats.meta.to), { day: 'numeric', month: 'long' }) })}
        </p>
        <p className={styles.wide}>{t('read.keys')}</p>
      </Note>
    </article>
  );
}

const Lines = ({ label, children }: { label?: string; children: ReactNode }) => (
  <ul aria-label={label} className={styles.lines}>
    {children}
  </ul>
);

/** Une ligne de détail : une image, un nom et sa précision, un chiffre à droite. */
function Line({
  icon,
  name,
  detail,
  mark,
  value,
  margin,
}: {
  icon: ReactNode;
  name: ReactNode;
  detail?: ReactNode;
  mark?: ReactNode;
  value: ReactNode;
  margin?: string;
}) {
  return (
    <li>
      {icon}
      <span className={styles.about}>
        {name}
        {detail ? <small>{detail}</small> : null}
      </span>
      {mark}
      <span className={styles.value}>
        <strong>{value}</strong>
        {margin ? <small>{margin}</small> : null}
      </span>
    </li>
  );
}
