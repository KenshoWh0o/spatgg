import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { UnitIcon } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { AmbientArt } from '@/components/page/AmbientArt';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { PlacementChart } from '@/components/stats/PlacementChart';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { averageTone } from '@/lib/perf';
import {
  compBySlug,
  compName,
  compSlug,
  RELIABLE,
  stats,
  statsVisible,
  styleValues,
  unitItems,
  unlockById,
} from '@/lib/stats';
import styles from './page.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

export function generateStaticParams() {
  return stats.comps.map((c) => ({ compo: compSlug(c) }));
}

export async function generateMetadata({ params }: PageProps<'/[locale]/meta/[compo]'>): Promise<Metadata> {
  const { compo } = await params;
  const locale = await getLocale();
  const comp = compBySlug.get(compo);
  const t = await getTranslations('metaPage');
  return { title: comp ? compName(comp, locale) : t('title') };
}

/** Fiche d'une compo : chiffres, plateau type, unités, objets, emblèmes, traits et déblocages. */
export default async function Page({ params }: PageProps<'/[locale]/meta/[compo]'>) {
  const { compo } = await params;
  const t = await getTranslations('compPage');
  const tm = await getTranslations('metaPage');
  if (!statsVisible) return <ComingSoon title={tm('title')} />;
  const comp = compBySlug.get(compo);
  if (!comp) notFound();
  return <CompSheet comp={comp} t={t} tm={tm} />;
}

type T = Awaited<ReturnType<typeof getTranslations<'compPage'>>>;
type TM = Awaited<ReturnType<typeof getTranslations<'metaPage'>>>;

async function CompSheet({ comp, t, tm }: { comp: Comp; t: T; tm: TM }) {
  const locale = await getLocale();
  const format = await getFormatter();
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number) => format.number(x, { style: 'percent' });
  const name = compName(comp, locale);
  const carry = comp.carry ? championById.get(comp.carry) : undefined;
  const art = carry?.art ?? carry?.splash ?? game.champions[0].splash;
  const style = tm(`styles.${comp.style}`, styleValues(comp));
  const champ = (id: string) => championById.get(id);
  const label = (id: string) => {
    const c = champ(id);
    return c ? tr(c.name, locale) : id;
  };

  // Plateau type, trié par coût ; 3 étoiles affichées si l'unité finit 3 étoiles dans au moins la moitié des parties.
  const board = comp.board
    .map((id) => ({ c: champ(id), u: comp.units.find((u) => u.id === id) }))
    .filter((x) => x.c != null)
    .sort((a, b) => a.c!.cost - b.c!.cost || a.c!.id.localeCompare(b.c!.id));

  const core = comp.units.filter((u) => u.freq >= 0.75);
  const flex = comp.units.filter((u) => u.freq < 0.75 && u.freq >= 0.15).slice(0, 10);

  // Porteurs d'objets : les carrys de la compo, dans l'ordre (carry principal d'abord).
  const holders = comp.carries
    .map((id) => comp.units.find((u) => u.id === id))
    .filter((u) => u != null && (u.items.length > 0 || u.builds.length > 0))
    .slice(0, 4);

  const traits = comp.traits.filter((x) => x.freq >= 0.3).slice(0, 10);
  const emblems = [...comp.emblems].sort((a, b) => b.n - a.n).slice(0, 8);
  const unlocks = comp.units
    .filter((u) => champ(u.id)?.unlockable && u.freq >= 0.15)
    .map((u) => ({ u, c: champ(u.id)!, unlock: unlockById.get(u.id) }));

  const stat = (value: string, caption: string, tone?: string) => (
    <div className={styles.stat}>
      <span className={`${styles.statValue} ${tone ?? ''}`}>{value}</span>
      <span className={styles.statLabel}>{caption}</span>
    </div>
  );

  return (
    <>
      <AmbientArt src={art} />
      <PageIntro title={name} back={{ href: '/meta', label: t('back') }}>
        <div className={styles.badges}>
          <GradeBadge kind="tier" value={comp.tier} category={tm('tierTitle', { tier: comp.tier })} />
          <span className={styles.pill}>{style}</span>
          <span className={styles.pill}>{t('games', { count: format.number(comp.n) })}</span>
          <span className={styles.pill}>{t('level', { level: format.number(comp.avgLevel, { maximumFractionDigits: 1 }) })}</span>
        </div>
      </PageIntro>

      {comp.n < RELIABLE ? (
        <p className={styles.warning} role="note">
          {t('smallSample', { count: RELIABLE })}
        </p>
      ) : null}

      <div className={styles.stats}>
        {stat(format.number(comp.avg, two), t('avg'), TEXT[averageTone(comp.avg)])}
        {stat(pct(comp.top4), t('top4'))}
        {stat(pct(comp.win), t('win'))}
        {stat(format.number(comp.pick, { style: 'percent', maximumFractionDigits: 1 }), t('play'))}
      </div>

      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.panel} aria-labelledby="board-title">
            <h2 id="board-title" className={styles.heading}>
              {t('boardTitle')}
              <span className={styles.headingNote}>{t('boardNote')}</span>
            </h2>
            <div className={styles.board}>
              {board.map(({ c, u }) => (
                <UnitIcon
                  key={c!.id}
                  src={c!.icon}
                  name={tr(c!.name, locale)}
                  cost={c!.cost}
                  stars={u && u.threeStar >= 0.5 ? 3 : 1}
                  items={unitItems(comp, c!.id, locale)}
                  size="board"
                />
              ))}
            </div>
          </section>

          <section className={styles.panel} aria-labelledby="placements-title">
            <h2 id="placements-title" className={styles.heading}>
              {t('placementsTitle')}
              <span className={styles.headingNote}>{t('placementsNote')}</span>
            </h2>
            <PlacementChart placements={comp.placements} />
          </section>

          <section className={styles.solid} aria-labelledby="units-title">
            <h2 id="units-title" className={styles.heading}>
              {t('unitsTitle')}
              <span className={styles.headingNote}>{t('unitsNote')}</span>
            </h2>
            {[
              { key: 'core', title: t('unitsCore'), list: core },
              { key: 'flex', title: t('unitsFlex'), list: flex },
            ]
              .filter((g) => g.list.length)
              .map((g) => (
                <div key={g.key} className={styles.group}>
                  <h3 className={styles.subheading}>{g.title}</h3>
                  <ul className={styles.rows}>
                    {g.list.map((u) => {
                      const c = champ(u.id);
                      return (
                        <li key={u.id} className={styles.row}>
                          {c ? <img src={c.icon} alt="" className={styles.rowIcon} data-cost={c.cost} loading="lazy" decoding="async" /> : null}
                          <span className={styles.rowMain}>
                            <span className={styles.rowName}>{label(u.id)}</span>
                            <span className={styles.rowSub}>
                              {t('unitPresence', { freq: pct(u.freq) })}
                              {u.threeStar >= 0.05 ? ` · ${t('threeStar', { rate: pct(u.threeStar) })}` : ''}
                            </span>
                          </span>
                          <span className={`${styles.rowValue} ${TEXT[averageTone(u.avg)]}`}>{format.number(u.avg, two)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
          </section>

          {holders.length ? (
            <section className={styles.solid} aria-labelledby="items-title">
              <h2 id="items-title" className={styles.heading}>
                {t('itemsTitle')}
                <span className={styles.headingNote}>{t('itemsNote')}</span>
              </h2>
              {holders.map((u) => {
                const c = champ(u!.id);
                const build = u!.builds[0];
                return (
                  <div key={u!.id} className={styles.group}>
                    <h3 className={styles.holder}>
                      {c ? <img src={c.icon} alt="" className={styles.rowIcon} data-cost={c.cost} loading="lazy" decoding="async" /> : null}
                      {label(u!.id)}
                    </h3>
                    {build ? (
                      <div className={styles.build}>
                        <span className={styles.buildItems}>
                          {build.items.map((id) => {
                            const item = itemById.get(id);
                            return item ? (
                              <img key={id} src={item.icon} alt={tr(item.name, locale)} title={tr(item.name, locale)} className={styles.buildIcon} loading="lazy" decoding="async" />
                            ) : null;
                          })}
                        </span>
                        <span className={styles.buildText}>
                          <span className={styles.rowName}>{t('buildTitle')}</span>
                          <span className={styles.rowSub}>{t('games', { count: format.number(build.n) })}</span>
                        </span>
                        <span className={`${styles.rowValue} ${TEXT[averageTone(build.avg)]}`}>{format.number(build.avg, two)}</span>
                      </div>
                    ) : (
                      <p className={styles.rowSub}>{t('noBuild')}</p>
                    )}
                    <ul className={styles.items} aria-label={t('bestItems')}>
                      {u!.items.map((i) => {
                        const item = itemById.get(i.id);
                        return (
                          <li key={i.id} className={styles.item}>
                            {item ? <img src={item.icon} alt="" className={styles.itemIcon} loading="lazy" decoding="async" /> : null}
                            <span className={styles.rowMain}>
                              <span className={styles.itemName}>{item ? tr(item.name, locale) : i.id}</span>
                              <span className={styles.rowSub}>{t('games', { count: format.number(i.n) })}</span>
                            </span>
                            <span className={`${styles.itemValue} ${TEXT[averageTone(i.avg)]}`}>{format.number(i.avg, two)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </section>
          ) : null}
        </div>

        <aside className={styles.aside}>
          <section className={styles.solid} aria-labelledby="emblems-title">
            <h2 id="emblems-title" className={styles.heading}>
              {t('emblemsTitle')}
              <span className={styles.headingNote}>{t('emblemsNote')}</span>
            </h2>
            {emblems.length ? (
              <ul className={styles.rows}>
                {emblems.map((e) => {
                  const item = itemById.get(e.id);
                  return (
                    <li key={e.id} className={styles.row}>
                      {item ? <img src={item.icon} alt="" className={styles.itemIcon} loading="lazy" decoding="async" /> : null}
                      <span className={styles.rowMain}>
                        <span className={styles.rowName}>{item ? tr(item.name, locale) : e.id}</span>
                        <span className={styles.rowSub}>
                          {e.holder ? `${t('emblemOn', { unit: label(e.holder) })} · ` : ''}
                          {t('games', { count: format.number(e.n) })}
                        </span>
                      </span>
                      <span className={`${styles.rowValue} ${TEXT[averageTone(e.avg)]}`}>{format.number(e.avg, two)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={styles.rowSub}>{t('noEmblems')}</p>
            )}
          </section>

          <section className={styles.solid} aria-labelledby="traits-title">
            <h2 id="traits-title" className={styles.heading}>
              {t('traitsTitle')}
              <span className={styles.headingNote}>{t('traitsNote')}</span>
            </h2>
            <ul className={styles.traits}>
              {traits.map((x) => {
                const trait = traitById.get(x.id);
                return (
                  <li key={`${x.id}-${x.units}`} className={styles.trait} data-style={x.style}>
                    {trait ? <img src={trait.icon} alt="" className={styles.traitIcon} loading="lazy" decoding="async" /> : null}
                    <span className={styles.traitName}>
                      {x.units} {trait ? tr(trait.name, locale) : x.id}
                    </span>
                    <span className={styles.traitFreq}>{pct(x.freq)}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          {unlocks.length ? (
            <section className={styles.solid} aria-labelledby="unlocks-title">
              <h2 id="unlocks-title" className={styles.heading}>
                {t('unlocksTitle')}
                <span className={styles.headingNote}>{t('unlocksNote')}</span>
              </h2>
              <ul className={styles.rows}>
                {unlocks.map(({ u, c, unlock }) => (
                  <li key={u.id} className={styles.unlock}>
                    <img src={c.icon} alt="" className={styles.rowIcon} data-cost={c.cost} loading="lazy" decoding="async" />
                    <span className={styles.rowMain}>
                      <span className={styles.rowName}>
                        {tr(c.name, locale)} <span className={styles.rowSub}>{pct(u.freq)}</span>
                      </span>
                      {unlock ? (
                        <span className={styles.unlockText}>{tr(unlock.conditions[0].description, locale)}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className={styles.solid} aria-labelledby="leveling-title">
            <h2 id="leveling-title" className={styles.heading}>
              {t('levelingTitle')}
            </h2>
            <p className={styles.note}>{t('levelingText')}</p>
          </section>
        </aside>
      </div>

      <DataNotes
        title={tm('dataTitle')}
        notes={[tm('dataMethod'), tm('dataScore'), tm('dataStyle'), tm('dataLimits')]}
      />
    </>
  );
}
