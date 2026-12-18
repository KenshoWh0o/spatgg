import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { LevelStrip } from '@/components/charte/LevelStrip';
import { TabPanels } from '@/components/charte/TabPanels';
import { UnitIcon } from '@/components/charte/UnitIcon';
import perf from '@/components/charte/perf.module.css';
import { CompHero } from '@/components/comp/CompHero';
import { CopyCode } from '@/components/comp/CopyCode';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PlacementChart } from '@/components/stats/PlacementChart';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { levelPlan } from '@/lib/leveling';
import { averageTone } from '@/lib/perf';
import {
  compBySlug,
  compName,
  compSlug,
  compTeamCode,
  missingCodeNames,
  RELIABLE,
  stats,
  statsVisible,
  styleValues,
  unitItems,
  unlockById,
} from '@/lib/stats';
import styles from './page.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

/** Une unité s'affiche 3 étoiles si elle finit 3 étoiles dans au moins la moitié des parties (règle de style, 9.8). */
const THREE_STAR = 0.5;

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

/** Fiche d'une compo : en-tête illustré, puis onglets Aperçu, Objets, Unités et Variantes (maquette compo). */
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
  const tu = await getTranslations('ui');
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  const pct = (x: number) => format.number(x, { style: 'percent' });
  const name = compName(comp, locale);
  const carry = comp.carry ? championById.get(comp.carry) : undefined;
  const art = carry?.art ?? carry?.splash ?? game.champions[0].splash;
  const champ = (id: string) => championById.get(id);
  const unitOf = (id: string) => comp.units.find((u) => u.id === id);
  const label = (id: string) => {
    const c = champ(id);
    return c ? tr(c.name, locale) : id;
  };
  const stars = (id: string): 1 | 3 => ((unitOf(id)?.threeStar ?? 0) >= THREE_STAR ? 3 : 1);

  // Plateau final, trié par coût ; 3 étoiles affichées si l'unité finit 3 étoiles dans au moins la moitié des parties.
  const board = comp.board
    .map((id) => champ(id))
    .filter((c) => c != null)
    .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));

  const core = comp.units.filter((u) => u.freq >= 0.75);
  const flex = comp.units.filter((u) => u.freq < 0.75 && u.freq >= 0.15).slice(0, 10);

  // Porteurs d'objets : les carrys de la compo, dans l'ordre (carry principal d'abord).
  const holders = comp.carries
    .map((id) => unitOf(id))
    .filter((u) => u != null && (u.items.length > 0 || u.builds.length > 0))
    .slice(0, 4);

  const carryRow = (u: (typeof comp.units)[number]) => {
    const c = champ(u.id);
    const build = u.builds[0];
    const ids = build ? build.items : u.items.slice(0, 3).map((i) => i.id);
    return (
      <li key={u.id} className={styles.row}>
        {c ? (
          <img
            src={c.icon}
            alt=""
            className={styles.rowIcon}
            data-cost={c.cost}
            data-tip={`unit:${c.id}`}
            loading="lazy"
            decoding="async"
          />
        ) : null}
        <span className={styles.rowMain}>
          <span className={styles.rowName}>{label(u.id)}</span>
          <span className={styles.rowSub}>{build ? t('games', { count: build.n }) : t('carryTopItems')}</span>
        </span>
        <span className={styles.buildItems}>
          {ids.map((id, index) => {
            const item = itemById.get(id);
            return item ? (
              <img
                key={`${id}-${index}`}
                src={item.icon}
                alt={tr(item.name, locale)}
                data-tip={`item:${id}`}
                className={styles.buildIcon}
                loading="lazy"
                decoding="async"
              />
            ) : null;
          })}
        </span>
        {/* Colonne gardée même vide : les objets restent alignés d'une ligne à l'autre. */}
        <span className={`${styles.rowValue} ${styles.carryValue} ${build ? TEXT[averageTone(build.avg)] : ''}`}>
          {build ? format.number(build.avg, two) : null}
        </span>
      </li>
    );
  };

  const traits = comp.traits.filter((x) => x.freq >= 0.3).slice(0, 10);
  const emblems = [...comp.emblems].sort((a, b) => b.n - a.n);
  const unlocks = comp.units
    .filter((u) => champ(u.id)?.unlockable && u.freq >= 0.15)
    .map((u) => ({ u, c: champ(u.id)!, unlock: unlockById.get(u.id) }));

  // Montée de niveau : repères des guides selon le style (lib/leveling.ts), jamais mesurés.
  const plan = levelPlan(comp);
  const planNote = t(`levelNotes.${plan.note}`, { reroll: plan.reroll, level: plan.level });

  // Variantes : la version principale d'abord, puis ce qui change par rapport au plateau type.
  const boardSet = new Set(comp.board);
  const variants = comp.variants.map((v) => ({
    ...v,
    added: v.units.filter((id) => !boardSet.has(id)),
    removed: comp.board.filter((id) => !v.units.includes(id)),
  }));
  const byCost = (ids: string[]) =>
    ids
      .map((id) => champ(id))
      .filter((c) => c != null)
      .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));

  const emblemRow = (e: (typeof emblems)[number]) => {
    const item = itemById.get(e.id);
    return (
      <li key={e.id} className={styles.row}>
        {item ? <img src={item.icon} alt="" className={styles.itemIcon} loading="lazy" decoding="async" /> : null}
        <span className={styles.rowMain}>
          <span className={styles.rowName}>{item ? tr(item.name, locale) : e.id}</span>
          <span className={styles.rowSub}>
            {e.holder ? `${t('emblemOn', { unit: label(e.holder) })}, ` : ''}
            {t('games', { count: e.n })}
          </span>
        </span>
        <span className={`${styles.rowValue} ${TEXT[averageTone(e.avg)]}`}>{format.number(e.avg, two)}</span>
      </li>
    );
  };

  const heading = (id: string, title: string, note?: string) => (
    <h2 id={id} className={styles.heading}>
      {title}
      {note ? <span className={styles.headingNote}>{note}</span> : null}
    </h2>
  );

  const delta = (x: number) =>
    format.number(x - comp.avg, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });

  const overview = (
    <div className={styles.overview}>
      <div className={styles.column}>
        <section className={styles.panel} aria-labelledby="board-title">
          {heading('board-title', t('boardTitle'), t('boardNote'))}
          <div className={styles.board}>
            {board.map((c) => (
              <UnitIcon
                key={c.id}
                id={c.id}
                src={c.icon}
                name={tr(c.name, locale)}
                cost={c.cost}
                stars={stars(c.id)}
                items={unitItems(comp, c.id, locale)}
                size="hero"
                showName
              />
            ))}
          </div>
        </section>

        {holders.length ? (
          <section className={styles.panel} aria-labelledby="carry-items-title">
            {heading('carry-items-title', t('carryItemsTitle'), t('carryItemsNote'))}
            <ul className={styles.rows}>{holders.slice(0, 3).map((u) => carryRow(u!))}</ul>
            <a href="#objets" className={styles.more}>
              {t('allItems')}
            </a>
          </section>
        ) : null}

        <section className={styles.panel} aria-labelledby="level-title">
          {heading('level-title', t('levelTitle'), t('levelNote'))}
          <LevelStrip steps={plan.steps} rolldownLevel={plan.rolldown} note={planNote} />
        </section>
      </div>

      <div className={styles.column}>
        <section className={styles.panel} aria-labelledby="placements-title">
          {heading('placements-title', t('placementsTitle'), t('placementsNote'))}
          <PlacementChart placements={comp.placements} />
        </section>

        <section className={styles.panel} aria-labelledby="top-emblems-title">
          {heading('top-emblems-title', t('emblemsTop'), t('emblemsTopNote'))}
          {emblems.length ? (
            <ul className={styles.emblemCards}>
              {[...emblems]
                .sort((a, b) => a.avg - b.avg)
                .slice(0, 3)
                .map((e) => {
                  const item = itemById.get(e.id);
                  const trait = item?.trait ? traitById.get(item.trait) : undefined;
                  return (
                    <li key={e.id} className={styles.emblemCard}>
                      {item ? <img src={item.icon} alt="" className={styles.emblemIcon} loading="lazy" decoding="async" /> : null}
                      <span className={styles.emblemText}>
                        <span className={styles.emblemName}>{trait ? tr(trait.name, locale) : item ? tr(item.name, locale) : e.id}</span>
                        <span className={`${styles.emblemValue} ${TEXT[averageTone(e.avg)]}`}>{format.number(e.avg, two)}</span>
                      </span>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className={styles.rowSub}>{t('noEmblems')}</p>
          )}
        </section>

        {unlocks.length ? (
          <section className={styles.panel} aria-labelledby="unlocks-title">
            {heading('unlocks-title', t('unlocksTitle'), t('unlocksNote'))}
            <ul className={styles.rows}>
              {unlocks.map(({ u, c, unlock }) => (
                <li key={u.id} className={styles.unlock}>
                  <img src={c.icon} alt="" className={styles.rowIcon} data-cost={c.cost} loading="lazy" decoding="async" />
                  <span className={styles.rowMain}>
                    <span className={styles.rowName}>
                      {tr(c.name, locale)} <span className={styles.rowSub}>{pct(u.freq)}</span>
                    </span>
                    {unlock ? <span className={styles.unlockText}>{tr(unlock.conditions[0].description, locale)}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );

  const unitRow = (u: (typeof core)[number]) => {
    const c = champ(u.id);
    return (
      <li key={u.id} className={styles.row}>
        {c ? <img src={c.icon} alt="" className={styles.rowIcon} data-cost={c.cost} loading="lazy" decoding="async" /> : null}
        <span className={styles.rowMain}>
          <span className={styles.rowName}>{label(u.id)}</span>
          <span className={styles.rowSub}>
            {t('unitPresence', { freq: pct(u.freq) })}
            {u.threeStar >= 0.05 ? `, ${t('threeStar', { rate: pct(u.threeStar) })}` : ''}
          </span>
        </span>
        <span className={styles.rowValues}>
          <span className={`${styles.rowValue} ${TEXT[averageTone(u.avg)]}`}>{format.number(u.avg, two)}</span>
          <span className={styles.rowDelta}>{t('impact', { delta: delta(u.avg) })}</span>
        </span>
      </li>
    );
  };

  const unitsPanel = (
    <div className={styles.overview}>
      <section className={styles.panel} aria-labelledby="units-title">
        {heading('units-title', t('unitsTitle'), t('unitsNote'))}
        <div className={styles.unitGroups}>
          {[
            { key: 'core', title: t('unitsCore'), list: core },
            { key: 'flex', title: t('unitsFlex'), list: flex },
          ]
            .filter((g) => g.list.length)
            .map((g) => (
              <div key={g.key} className={styles.group}>
                <h3 className={styles.subheading}>{g.title}</h3>
                <ul className={styles.rows}>{g.list.map(unitRow)}</ul>
              </div>
            ))}
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="traits-title">
        {heading(
          'traits-title',
          t('traitsTitle'),
          t('traitsNote', { level: format.number(comp.avgLevel, { maximumFractionDigits: 1 }) }),
        )}
        <ul className={styles.traits}>
          {traits.map((x) => {
            const trait = traitById.get(x.id);
            return (
              <li key={`${x.id}-${x.units}`} className={styles.trait} data-style={x.style} data-tip={`trait:${x.id}`}>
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
    </div>
  );

  const itemsPanel = (
    <div className={styles.stack}>
      {holders.length ? (
        <section className={styles.panel} aria-labelledby="items-title">
          {heading('items-title', t('itemsTitle'), t('itemsNote'))}
          <div className={styles.holders}>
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
                        {build.items.map((id, index) => {
                          const item = itemById.get(id);
                          return item ? (
                            <img
                              key={`${id}-${index}`}
                              src={item.icon}
                              alt={tr(item.name, locale)}
                              data-tip={`item:${id}`}
                              className={styles.buildIcon}
                              loading="lazy"
                              decoding="async"
                            />
                          ) : null;
                        })}
                      </span>
                      <span className={styles.buildText}>
                        <span className={styles.rowName}>{t('buildTitle')}</span>
                        <span className={styles.rowSub}>{t('games', { count: build.n })}</span>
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
                            <span className={styles.rowSub}>{t('games', { count: i.n })}</span>
                          </span>
                          <span className={`${styles.itemValue} ${TEXT[averageTone(i.avg)]}`}>{format.number(i.avg, two)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <p className={styles.rowSub}>{t('noBuild')}</p>
      )}

      <section className={styles.panel} aria-labelledby="emblems-title">
        {heading('emblems-title', t('emblemsTitle'), t('emblemsNote'))}
        {emblems.length ? <ul className={styles.columns}>{emblems.map(emblemRow)}</ul> : <p className={styles.rowSub}>{t('noEmblems')}</p>}
      </section>
    </div>
  );

  const variantsPanel = (
    <section className={styles.panel} aria-labelledby="variants-title">
      {heading('variants-title', t('variantsTitle'), t('variantsNote'))}
      {variants.length ? (
        <ul className={styles.variants}>
          {variants.map((v, index) => (
            <li key={v.units.join('|')} className={styles.variant}>
              <div className={styles.variantHead}>
                <span className={styles.rowMain}>
                  <span className={styles.rowName}>
                    {index === 0 && !v.added.length && !v.removed.length
                      ? t('variantMain')
                      : [
                          ...v.added.map((id) => t('variantWith', { unit: label(id) })),
                          ...v.removed.map((id) => t('variantWithout', { unit: label(id) })),
                        ].join(', ') || t('variantMain')}
                  </span>
                  <span className={styles.rowSub}>
                    {t('games', { count: v.n })}, {t('variantTop4', { rate: pct(v.top4) })}
                  </span>
                </span>
                <span className={`${styles.rowValue} ${TEXT[averageTone(v.avg)]}`}>{format.number(v.avg, two)}</span>
              </div>
              <div className={styles.variantUnits}>
                {byCost(v.units).map((c) => (
                  <span key={c.id} className={styles.variantUnit} data-new={v.added.includes(c.id) ? '' : undefined}>
                    <UnitIcon
                      id={c.id}
                      src={c.icon}
                      name={tr(c.name, locale)}
                      cost={c.cost}
                      stars={stars(c.id)}
                      size="card"
                      showName
                    />
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.rowSub}>{t('noVariants')}</p>
      )}
    </section>
  );

  return (
    <>
      <CompHero
        title={name}
        art={art}
        tier={comp.tier}
        tierLabel={comp.tier ? tm('tierTitle', { tier: comp.tier }) : tm('noTier')}
        back={{ href: '/meta', label: t('back') }}
        meta={t('heroMeta', {
          style: tm(`stylePill.${comp.style}`, styleValues(comp)),
          contest: tm(`contestInline.${comp.contest}`),
          count: comp.n,
          patch: game.meta.patch,
        })}
        stats={[
          {
            value: format.number(comp.avg, two),
            label: t('avg'),
            tone: TEXT[averageTone(comp.avg)],
            detail: comp.margin !== null ? { label: tu('margin'), value: `±${format.number(comp.margin, two)}` } : undefined,
          },
          { value: pct(comp.top4), label: t('top4') },
          { value: pct(comp.win), label: t('win') },
          { value: format.number(comp.pick, { style: 'percent', maximumFractionDigits: 1 }), label: t('play') },
        ]}
        action={<CopyCode code={compTeamCode(comp)} missing={missingCodeNames(comp, locale)} variant="full" />}
      />

      {comp.n < RELIABLE ? (
        <p className={styles.warning} role="note">
          {t('smallSample', { count: RELIABLE })}
        </p>
      ) : null}

      <div className={styles.tabs}>
        <TabPanels
          label={t('tabsLabel')}
          items={[
            { id: 'apercu', label: t('tabs.overview') },
            { id: 'objets', label: t('tabs.items') },
            { id: 'unites', label: t('tabs.units') },
            { id: 'variantes', label: t('tabs.variants') },
          ]}
        >
          {overview}
          {itemsPanel}
          {unitsPanel}
          {variantsPanel}
        </TabPanels>
      </div>

      <DataNotes
        title={tm('dataTitle')}
        notes={[tm('marginNote'), tm('dataMethod'), tm('dataScore'), tm('dataStyle'), t('dataLevels'), t('dataAugments'), tm('dataLimits')]}
      />
    </>
  );
}
