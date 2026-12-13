import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { CompRow } from '@/components/meta/CompRow';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageHero } from '@/components/page/PageHero';
import perf from '@/components/charte/perf.module.css';
import { Link } from '@/i18n/navigation';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { averageTone, TIERS, type Tier } from '@/lib/perf';
import { compCardProps, compName, compSlug, RELIABLE, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

/** Filtres de style : une clé par bouton radio, lue par le CSS de la page (aucun script). */
const FILTERS = ['all', 'level8', 'level9', 'reroll', 'hybrid'] as const;
type StyleKey = Exclude<(typeof FILTERS)[number], 'all'>;

const styleKey = (comp: Comp): StyleKey =>
  comp.style === 'level' ? (comp.level >= 9 ? 'level9' : 'level8') : comp.style;

/** Tris proposés par les en-têtes de colonnes (cahier des charges : placement moyen, top 4, victoire, popularité). */
const SORTS = ['avg', 'top4', 'win', 'play'] as const;

/** Groupes affichés à l'arrivée : S, A et B (maquette). C, D et les compos trop rares s'affichent au clic. */
type Group = Tier | 'rare';
const LOW: Group[] = ['C', 'D', 'rare'];

type Row =
  | { kind: 'tier'; tier: Group; styles: string; order: number }
  | { kind: 'comp'; comp: Comp; order: number; ranks: Record<string, number> };

/**
 * Lignes de la liste dans l'ordre des tiers, avec pour chaque compo son rang selon chaque tri.
 * Le CSS lit ces rangs (propriété order) quand un autre tri est coché : la liste se réordonne sans script.
 */
function buildRows(comps: Comp[]): Row[] {
  const rank = (score: (c: Comp) => number) =>
    new Map([...comps].sort((a, b) => score(b) - score(a)).map((c, index) => [c.id, index + 1]));
  const byTop4 = rank((c) => c.top4);
  const byWin = rank((c) => c.win);
  const byPlay = rank((c) => c.pick);
  const rows: Row[] = [];
  for (const tier of [...TIERS, 'rare'] as Group[]) {
    const list = comps.filter((c) => (c.tier ?? 'rare') === tier);
    if (!list.length) continue;
    rows.push({ kind: 'tier', tier, styles: [...new Set(list.map(styleKey))].join(' '), order: rows.length });
    for (const comp of list)
      rows.push({
        kind: 'comp',
        comp,
        order: rows.length,
        ranks: { '--by-top4': byTop4.get(comp.id)!, '--by-win': byWin.get(comp.id)!, '--by-play': byPlay.get(comp.id)! },
      });
  }
  return rows;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/** Méta : les compos détectées dans nos parties, classées par tier (maquettes meta-mobile et meta-ordinateur). */
export default async function Page() {
  const t = await getTranslations('metaPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const locale = await getLocale();
  const format = await getFormatter();
  const comps = stats.comps;
  const top = comps[0];
  const topCarry = top?.carry ? championById.get(top.carry) : undefined;
  const heroArt = topCarry?.art ?? topCarry?.splash ?? game.champions[0].splash;
  const rows = buildRows(comps);
  const low = comps.filter((c) => LOW.includes(c.tier ?? 'rare'));
  const popular = [...comps].sort((a, b) => b.pick - a.pick).slice(0, 3);
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });
  const pct = (x: number, digits = 0) => format.number(x, { style: 'percent', maximumFractionDigits: digits });
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

  // Emblèmes du moment : à la place des « Augments du moment » de la maquette, que l'API de Riot ne donne plus.
  const emblems = stats.items
    .filter((i) => itemById.get(i.id)?.kind === 'emblem' && i.n >= RELIABLE)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 4)
    .map((i) => ({ ...i, item: itemById.get(i.id)! }));

  const pill = (comp: Comp) => t(`stylePill.${comp.style}`, styleValues(comp));
  const subtitle = (comp: Comp) => {
    const style = pill(comp);
    const carry = comp.carry ? championById.get(comp.carry) : undefined;
    if (!carry) return style;
    const name = tr(carry.name, locale);
    return comp.style === 'reroll' ? t('subtitleReroll', { style, carry: name }) : t('subtitleCarry', { style, carry: name });
  };

  return (
    <div className={styles.page}>
      <PageHero
        art={heroArt}
        title={t('title')}
        kicker={t('kicker', { patch: game.meta.patch, games: format.number(stats.meta.games) })}
        intro={t('lead')}
      >
        <span className="sr-only">{t('sampleLabel')}</span>
        <span className={styles.info}>{t('rank')}</span>
        <span className={styles.info}>{t('queue')}</span>
        <span className={styles.info}>{t('region')}</span>
        <fieldset className={styles.filter}>
          <legend className="sr-only">{t('styleFilter')}</legend>
          {FILTERS.map((key) => (
            <label key={key} className={styles.filterOption}>
              <input type="radio" name="style" value={key} defaultChecked={key === 'all'} className={styles.filterInput} />
              <span className={styles.filterChip}>{t(`styleFilters.${key}`)}</span>
            </label>
          ))}
        </fieldset>
      </PageHero>

      {comps.length === 0 ? <p className={styles.empty}>{t('empty')}</p> : null}

      {popular.length ? (
        <section className={styles.popularMobile} aria-labelledby="popular-mobile">
          <h2 id="popular-mobile" className={styles.heading}>
            {t('popularTitle')}
            <span className={styles.headingNote}>{t('popularNote')}</span>
          </h2>
          <ul className={styles.cards}>
            {popular.map((comp) => {
              const carry = comp.carry ? championById.get(comp.carry) : undefined;
              return (
                <li key={comp.id}>
                  <Link href={`/meta/${compSlug(comp)}`} className={styles.card}>
                    {carry ? <img src={carry.art ?? carry.splash} alt="" className={styles.cardArt} loading="lazy" decoding="async" /> : null}
                    {comp.tier ? (
                      <span className={styles.cardBadge}>
                        <GradeBadge kind="tier" value={comp.tier} size="sm" />
                      </span>
                    ) : null}
                    <span className={styles.cardName}>{compName(comp, locale)}</span>
                    <span className={styles.cardValue}>{t('playedShare', { value: pct(comp.pick, 1) })}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.list}>
          <fieldset className={styles.columns}>
            <legend className="sr-only">{t('sortLabel')}</legend>
            <span aria-hidden="true">{t('columns.comp')}</span>
            <span aria-hidden="true">{t('columns.units')}</span>
            {SORTS.map((key) => (
              <label key={key} className={styles.sortOption}>
                <input type="radio" name="sort" value={key} defaultChecked={key === 'avg'} className={styles.sortInput} />
                <span className={styles.sortLabel}>{t(`columns.${key}`)}</span>
              </label>
            ))}
            <span aria-hidden="true">{t('columns.games')}</span>
          </fieldset>

          <ul className={styles.rows}>
            {rows.map((row) =>
              row.kind === 'tier' ? (
                <li
                  key={`tier-${row.tier}`}
                  id={`tier-${row.tier}`}
                  className={styles.tierRow}
                  data-tier={row.tier}
                  data-styles={row.styles}
                  style={{ '--by-avg': row.order } as CSSProperties}
                >
                  {row.tier === 'rare' ? null : <GradeBadge kind="tier" value={row.tier} size="sm" />}
                  <span className={styles.tierText}>
                    <h2 className={styles.tierName}>
                      {row.tier === 'rare' ? t('rareTitle') : t('tierTitle', { tier: row.tier })}
                    </h2>
                    <span className={styles.tierNote}>
                      {row.tier === 'rare' ? t('rareNote') : t(`tierNote.${row.tier}`)}
                    </span>
                  </span>
                </li>
              ) : (
                <li
                  key={row.comp.id}
                  className={styles.item}
                  data-tier={row.comp.tier ?? 'rare'}
                  data-style={styleKey(row.comp)}
                  style={{ '--by-avg': row.order, ...row.ranks } as CSSProperties}
                >
                  <CompRow
                    {...compCardProps(row.comp, locale)}
                    style={pill(row.comp)}
                    contest={t(`contest.${row.comp.contest}`)}
                    subtitle={subtitle(row.comp)}
                    small={row.comp.n < RELIABLE}
                  />
                </li>
              ),
            )}
          </ul>

          {low.length ? (
            <label className={styles.more}>
              <input type="checkbox" className={styles.moreInput} />
              <span className={styles.moreShow}>{t('lowShow', { count: low.length })}</span>
              <span className={styles.moreHide}>{t('lowHide')}</span>
            </label>
          ) : null}
        </div>

        <aside className={styles.aside}>
          {popular.length ? (
            <section className={styles.panel} aria-labelledby="popular-title">
              <h2 id="popular-title" className={styles.panelTitle}>
                {t('popularTitle')}
              </h2>
              <ul className={styles.panelList}>
                {popular.map((comp) => {
                  const carry = comp.carry ? championById.get(comp.carry) : undefined;
                  return (
                    <li key={comp.id}>
                      <Link href={`/meta/${compSlug(comp)}`} className={styles.panelRow}>
                        {carry ? (
                          <img src={carry.icon} alt="" className={styles.panelIcon} data-cost={carry.cost} loading="lazy" decoding="async" />
                        ) : null}
                        <span className={styles.panelName}>{compName(comp, locale)}</span>
                        <span className={styles.panelValue}>{pct(comp.pick, 1)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {emblems.length ? (
            <section className={styles.panel} aria-labelledby="emblems-title">
              <h2 id="emblems-title" className={styles.panelTitle}>
                {t('emblemsTitle')}
                <span className={styles.panelNote}>{t('emblemsNote')}</span>
              </h2>
              <ul className={styles.panelList}>
                {emblems.map((emblem) => {
                  const trait = emblem.item.trait ? traitById.get(emblem.item.trait) : undefined;
                  return (
                    <li key={emblem.id}>
                      <Link href="/emblems" className={styles.panelRow}>
                        <img src={emblem.item.icon} alt="" className={styles.panelEmblem} loading="lazy" decoding="async" />
                        <span className={styles.panelName}>{trait ? tr(trait.name, locale) : tr(emblem.item.name, locale)}</span>
                        <span className={`${styles.panelValue} ${TEXT[averageTone(emblem.avg)]}`}>{format.number(emblem.avg, two)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link href="/emblems" className={styles.panelLink}>
                {t('emblemsLink')}
              </Link>
            </section>
          ) : null}
        </aside>
      </div>

      <DataNotes
        title={t('dataTitle')}
        notes={[
          t('dataSample', {
            games: format.number(stats.meta.games),
            from: date(stats.meta.from),
            to: date(stats.meta.to),
          }),
          t('privateNote'),
          t('dataMethod'),
          t('dataScore'),
          t('dataContest'),
          t('dataStyle'),
          t('dataLimits'),
        ]}
      />
    </div>
  );
}
