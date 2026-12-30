import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { CopyCode } from '@/components/comp/CopyCode';
import { HexBoard } from '@/components/comp/HexBoard';
import { PinButton } from '@/components/comp/PinButton';
import { Icon } from '@/components/icons/Icon';
import { Equalizer } from '@/components/stage/Equalizer';
import { Figure, Figures } from '@/components/stage/Figure';
import { ItemIcon } from '@/components/stage/ItemIcon';
import { Portrait } from '@/components/stage/Portrait';
import { StageArt } from '@/components/stage/StageArt';
import { Stars } from '@/components/stage/Stars';
import { TierMark } from '@/components/stage/TierMark';
import { TraitMark } from '@/components/stage/TraitMark';
import { Tabs } from '@/components/ui/Tabs';
import { JumpNav } from '@/components/ui/JumpNav';
import { Link } from '@/i18n/navigation';
import { CARD } from '@/lib/cards/format';
import { compSheet } from '@/lib/comp-sheet';
import { compById, comps, compTeamCode, missingCodes, stats, statsVisible } from '@/lib/comps';
import { numbers } from '@/lib/format';
import { averageTier } from '@/lib/perf';
import { traitHref, unitHref } from '@/lib/slugs';
import styles from './page.module.css';

/** Toutes les fiches sont construites au build ; une adresse inconnue donne une vraie page 404. */
export function generateStaticParams() {
  return comps.map((comp) => ({ compo: comp.id }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/meta/[compo]'>): Promise<Metadata> {
  const { compo } = await params;
  const comp = compById.get(compo);
  if (!comp) return {};
  const locale = await getLocale();
  const t = await getTranslations('comp');
  const { full } = compSheet(comp, locale).names;
  return {
    title: full,
    description: t('description', { name: full, patch: stats.meta.patch, avg: numbers(locale).place(comp.avg) }),
    openGraph: { images: [{ url: `/api/comps/card/${comp.id}?locale=${locale}`, ...CARD }] },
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

/** Fiche d'une compo, dans l'ordre des décisions d'une partie. */
export default async function Page({ params }: PageProps<'/[locale]/meta/[compo]'>) {
  const { compo } = await params;
  const comp = compById.get(compo);
  if (!comp || !statsVisible) notFound();
  const locale = await getLocale();
  const t = await getTranslations('comp');
  const tu = await getTranslations('ui');
  const ts = await getTranslations('styles');
  const format = await getFormatter();
  const n = numbers(locale);
  const sheet = compSheet(comp, locale);
  const { names, plan } = sheet;
  const day = (date: string) => format.dateTime(new Date(date), { day: 'numeric', month: 'long' });
  const previous = comp.previous;

  return (
    <article className={styles.sheet}>
      <header className={styles.hero}>
        <div className={styles.scene}>
          <StageArt arts={sheet.arts} morph={`art-${comp.id}`} className={styles.art} />
          <Link href="/meta" className={styles.back}>
            <Icon name="back" small />
            {t('back')}
          </Link>
          <div className={styles.heading}>
            <TierMark tier={comp.tier} size="lg" />
            <div>
              <h1 className={styles.name}>
                {names.lead} <span>{names.trait}</span>
              </h1>
              <p className={styles.style}>{t('styleAt', { style: ts(sheet.style), level: plan.rolldown })}</p>
            </div>
          </div>
        </div>
        <div className={styles.summary}>
          <Figures className={styles.figures}>
            <Figure
              size="xl"
              tier={comp.tier}
              value={n.place(comp.avg)}
              label={tu('avg')}
              note={<span title={tu('marginHint')}>{tu('margin', { margin: n.place(comp.margin) })}</span>}
            />
            <Figure size="lg" value={n.percent(comp.top4)} label={tu('top4')} />
            <Figure size="lg" value={n.percent(comp.win)} label={tu('win')} />
            <Figure size="lg" value={n.short(comp.perGame)} label={tu('perGame')} />
          </Figures>
          <div className={styles.actions}>
            <CopyCode primary code={compTeamCode(comp)} missing={missingCodes(comp, locale)} />
            <PinButton id={comp.id} name={names.full} />
          </div>
        </div>
      </header>

      <JumpNav
        label={t('sections.label')}
        className={styles.jump}
        items={(['board', 'items', 'levels', 'miss', 'better', 'contest', 'patch'] as const).map((id) => ({ id, label: t(`sections.${id}`) }))}
      />

      <div className={styles.places}>
        <Equalizer places={comp.places} size="lg" />
      </div>

      <Section id="board" title={t('boardTitle')}>
        <Tabs
          label={t('boardTitle')}
          initial={sheet.mainBoard}
          className={styles.boards}
          items={sheet.boards.map((board) => ({
            key: String(board.level),
            label: tu('level', { level: board.level }),
            panel: (
              <div className={styles.board}>
                <HexBoard units={board.units} label={t('boardLabel', { level: board.level })} />
                <div className={styles.boardSide}>
                  <p className={styles.quiet}>{t('boardStat', { n: board.n, avg: n.place(board.avg) })}</p>
                  <ul className={styles.traits} aria-label={t('traits')}>
                    {board.traits.map((x) => (
                      <li key={x.trait.id}>
                        <Link href={traitHref(x.trait.id)} data-tip={`trait:${x.trait.id}`}>
                          <TraitMark trait={x.trait} style={x.style} count={x.count} tip={false} named={false} />
                          {x.trait.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ),
          }))}
        />
        <p className={styles.note}>{t('boardNote')}</p>
      </Section>

      <Section id="items" title={t('itemsTitle')}>
        <div className={styles.carriers}>
          {sheet.carriers.map((carrier) => (
            <article key={carrier.unit.id} className={styles.carrier}>
              <h3>
                <Link href={unitHref(carrier.unit.id)}>
                  <Portrait unit={carrier.unit} size="lg" named={false} />
                  <span>
                    {carrier.unit.name}
                    <span className={styles.role}>{t(carrier.role)}</span>
                  </span>
                </Link>
              </h3>
              <ul className={styles.builds}>
                {carrier.builds.map((build, i) => (
                  <li key={i} data-first={i === 0 || undefined}>
                    <span className={styles.build}>
                      {build.items.map((item, k) => (
                        <ItemIcon key={k} item={item} size={i === 0 ? 'lg' : 'md'} />
                      ))}
                    </span>
                    <span className={styles.buildStat}>
                      <strong data-tier={averageTier(build.avg)}>{n.place(build.avg)}</strong>
                      <span>
                        {t('buildPlayed')} {n.percent(build.rate)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {carrier.items.length ? (
                <div className={styles.single}>
                  <h4>{t('single')}</h4>
                  <ul>
                    {carrier.items.map((x) => (
                      <li key={x.item.id} data-way={x.sure ? (x.delta < 0 ? 'up' : 'down') : undefined}>
                        <ItemIcon item={x.item} />
                        <span>{n.signed(x.delta)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          ))}
        </div>
        <p className={styles.note}>{t('singleHint')}</p>

        <div className={styles.pair}>
          <div>
            <h3 className={styles.sub}>{t('componentsTitle')}</h3>
            <p className={styles.quiet}>{t('componentsText')}</p>
            <ol className={styles.components}>
              {sheet.components.map((x) => (
                <li key={x.item.id}>
                  <ItemIcon item={x.item} size="lg" />
                  <span>{n.short(x.perBoard)}</span>
                </li>
              ))}
            </ol>
          </div>
          {sheet.early.length ? (
            <div>
              <h3 className={styles.sub}>{t('startTitle')}</h3>
              <p className={styles.quiet}>{t('startText')}</p>
              <ul className={styles.early}>
                {sheet.early.map((unit) => (
                  <li key={unit.id}>
                    <Link href={unitHref(unit.id)}>
                      <Portrait unit={unit} size="md" named={false} />
                      {unit.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Section>

      <Section id="levels" title={t('levelsTitle')} text={t(`notes.${plan.note}`)}>
        <ol className={styles.track}>
          {plan.steps.map((step) => (
            <li key={step.level} data-roll={step.level === plan.rolldown || undefined}>
              <span className={styles.stage}>{step.stage}</span>
              <span className={styles.stepLevel}>{tu('level', { level: step.level })}</span>
              <span className={styles.quiet}>
                {t('levelOdds', { odds: n.percent(sheet.odds.at[step.level]), cost: sheet.odds.cost })}
              </span>
              {step.level === plan.rolldown ? <strong>{t('rollHere')}</strong> : null}
            </li>
          ))}
        </ol>
        {sheet.reroll ? (
          <p className={styles.cost}>
            {t('cost', {
              owned: sheet.reroll.owned,
              level: sheet.reroll.level,
              name: names.lead,
              stars: sheet.reroll.target === 9 ? 3 : 2,
              alone: n.count(sheet.reroll.alone),
              shared: n.count(sheet.reroll.shared),
              taken: sheet.reroll.taken,
            })}{' '}
            <Link href={{ pathname: '/tools/reroll', query: { unit: sheet.reroll.unit, level: sheet.reroll.level } }}>
              {t('costLink')}
            </Link>
          </p>
        ) : null}
        <p className={styles.note}>{t('levelsNote')}</p>
      </Section>

      <Section id="miss" title={t('missTitle')}>
        <div className={styles.pair}>
          {sheet.misses.length ? (
            <div>
              <p className={styles.quiet}>{t('missText')}</p>
              {sheet.misses.map((miss) => (
                <div key={miss.unit.id} className={styles.miss}>
                  <Portrait unit={miss.unit} size="md" />
                  <ul>
                    {miss.stars.map((s) => (
                      <li key={s.star}>
                        <Stars count={s.star} />
                        <span className="sr-only">{tu('stars', { count: s.star })}</span>
                        <strong data-tier={averageTier(s.avg)}>{n.place(s.avg)}</strong>
                        <span className={styles.quiet}>{t('missShare', { share: n.percent(s.share) })}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}
          <div>
            <h3 className={styles.sub}>{t('finalTitle')}</h3>
            <ul className={styles.levels}>
              {sheet.levels.map((l) => (
                <li key={l.level} data-tier={averageTier(l.avg)}>
                  <span>{tu('level', { level: l.level })}</span>
                  <span className={styles.meter} style={{ ['--w' as string]: (8.5 - l.avg) / 7.5 }} />
                  <strong>{n.place(l.avg)}</strong>
                  <span className={styles.quiet}>{n.percent(l.share)}</span>
                </li>
              ))}
            </ul>
            <p className={styles.note}>{t('finalText')}</p>
          </div>
        </div>
      </Section>

      {sheet.levers.length ? (
        <Section id="better" title={t('betterTitle')} text={t('betterText')}>
          <ul className={styles.levers}>
            {sheet.levers.map((lever, i) => (
              <li key={i}>
                {lever.unit ? <Portrait unit={lever.unit} size="md" named={false} /> : null}
                {lever.item ? <ItemIcon item={lever.item} size="lg" named={false} /> : null}
                <span className={styles.leverName}>
                  {lever.unit?.name ?? lever.item?.name}
                  {lever.holder ? <span className={styles.quiet}> {t('leverOn', { name: lever.holder.name })}</span> : null}
                  <span className={styles.quiet}>{t('leverRate', { rate: n.percent(lever.rate) })}</span>
                </span>
                <span className={styles.leverDelta} data-way={lever.delta < 0 ? 'up' : 'down'}>
                  {n.signed(lever.delta)}
                  <span className={styles.quiet}>{tu('margin', { margin: n.place(lever.margin) })}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section id="contest" title={t('contestTitle')}>
        <ul className={styles.contest}>
          {comp.contested.map((c) => (
            <li key={c.players}>
              <span className={styles.heads} aria-hidden="true">
                {Array.from({ length: c.players }, (_, i) => (
                  <Icon key={i} name="players" />
                ))}
              </span>
              <strong data-tier={averageTier(c.avg)}>{n.place(c.avg)}</strong>
              <span className={styles.quiet}>
                {c.players === 1 ? t('contestAlone') : t('contestMany', { players: c.players })},{' '}
                {tu('boards', { count: c.n })}
              </span>
            </li>
          ))}
        </ul>
        <h3 className={styles.sub}>{t('pivotTitle')}</h3>
        {sheet.pivots.length ? (
          <ul className={styles.pivots}>
            {sheet.pivots.map((p) => (
              <li key={p.comp.id}>
                <Link href={`/meta/${p.comp.id}`} className={styles.pivot}>
                  <Portrait unit={p.unit} size="lg" named={false} tip={false} />
                  <span>
                    <span className={styles.pivotName}>
                      {p.names.lead} <span>{p.names.trait}</span>
                    </span>
                    <span className={styles.quiet}>
                      {tu('tier', { tier: p.comp.tier })}, {n.place(p.comp.avg)}
                    </span>
                  </span>
                </Link>
                {p.shared.length ? (
                  <p className={styles.shared}>
                    <span className={styles.quiet}>{t('pivotShared')}</span>
                    {p.shared.map((unit) => (
                      <Portrait key={unit.id} unit={unit} size="xs" />
                    ))}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.quiet}>{t('pivotNone')}</p>
        )}
      </Section>

      <Section id="patch" title={t('patchTitle', { patch: stats.meta.patch })}>
        {previous && sheet.trend && stats.meta.previous ? (
          <p className={styles.intro}>
            {t('patchAvg', {
              before: n.place(previous.avg),
              after: n.place(comp.avg),
              from: stats.meta.previous.patch,
              to: stats.meta.patch,
            })}{' '}
            {sheet.trend.way === 'steady' ? `${t('patchSteady')} ` : ''}
            {t('patchPick', {
              before: n.percent(previous.pick),
              after: n.percent(comp.pick),
              from: stats.meta.previous.patch,
              to: stats.meta.patch,
            })}
          </p>
        ) : (
          <p className={styles.intro}>{t('patchNew', { from: stats.meta.previous?.patch ?? '' })}</p>
        )}
        {sheet.changes.length ? (
          <ul className={styles.changes}>
            {sheet.changes.map((change) => (
              <li key={change.ref} data-way={change.direction} data-tip={change.ref}>
                <img src={change.icon} alt="" width={64} height={64} loading="lazy" decoding="async" />
                <span className={styles.changeName}>{change.name}</span>
                <span className={styles.values}>
                  {change.values.map((v, i) => (
                    <span key={i}>
                      {v.label || v.before ? <span className={styles.quiet}>{[v.label, v.before].filter(Boolean).join(', ')} </span> : null}
                      <s>{v.from}</s> <b>{v.to}</b>
                      {v.after ? <span className={styles.quiet}> {v.after}</span> : null}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.quiet}>{t('patchNone')}</p>
        )}
        <p className={styles.note}>
          {t('sample', {
            boards: comp.n,
            games: stats.meta.games,
            from: day(stats.meta.from),
            to: day(stats.meta.to),
          })}{' '}
          {t('patchMid', { date: day(stats.meta.to) })}
        </p>
      </Section>
    </article>
  );
}
