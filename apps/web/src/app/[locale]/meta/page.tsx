import type { Metadata } from 'next';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { GradeBadge } from '@/components/charte/GradeBadge';
import { CompRow } from '@/components/meta/CompRow';
import { AmbientArt } from '@/components/page/AmbientArt';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { StatsSample } from '@/components/stats/StatsSample';
import { Link } from '@/i18n/navigation';
import { championById, game } from '@/lib/game';
import { TIERS, type Tier } from '@/lib/perf';
import { compCardProps, compName, compSlug, RELIABLE, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

/** Filtres de style : une clé par case à cocher, lue par le CSS de la page (aucun script). */
const FILTERS = ['all', 'level8', 'level9', 'reroll', 'hybrid'] as const;
type StyleKey = Exclude<(typeof FILTERS)[number], 'all'>;

const styleKey = (comp: Comp): StyleKey =>
  comp.style === 'level' ? (comp.level >= 9 ? 'level9' : 'level8') : comp.style;

/** Tiers dépliés à l'arrivée ; les autres se déplient au clic (charte : « les détails se déplient »). */
const OPEN: Tier[] = ['S', 'A'];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/** Méta : les compos détectées dans nos parties, une ligne chacune, classées par tier (maquette meta-ordinateur). */
export default async function Page() {
  const t = await getTranslations('metaPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const locale = await getLocale();
  const format = await getFormatter();
  const comps = stats.comps;
  const top = comps[0];
  const art = (top?.carry ? championById.get(top.carry)?.art : null) ?? game.champions[0].splash;
  const tiers = TIERS.map((tier) => ({ tier, list: comps.filter((c) => c.tier === tier) })).filter((s) => s.list.length);
  const popular = [...comps].sort((a, b) => b.pick - a.pick).slice(0, 5);
  const maxPick = popular[0]?.pick ?? 1;
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });
  const styleOf = (comp: Comp) =>
    t('cardStyle', { style: t(`styles.${comp.style}`, styleValues(comp)), games: format.number(comp.n) });
  const countOf = (list: Comp[], key: (typeof FILTERS)[number]) =>
    key === 'all' ? list.length : list.filter((c) => styleKey(c) === key).length;

  return (
    <>
      <AmbientArt src={art} />
      <PageIntro
        title={t('title')}
        intro={t('intro', {
          patch: game.meta.patch,
          games: format.number(stats.meta.games),
          from: date(stats.meta.from),
          to: date(stats.meta.to),
        })}
        size="hero"
      />

      {comps.length === 0 ? <p className={styles.empty}>{t('empty')}</p> : null}

      <div className={styles.layout}>
        <div className={styles.meta}>
          <fieldset className={styles.filter}>
            <legend className="sr-only">{t('styleFilter')}</legend>
            {FILTERS.map((key) => (
              <label key={key} className={styles.filterOption}>
                <input type="radio" name="style" value={key} defaultChecked={key === 'all'} className={styles.filterInput} />
                <span className={styles.filterChip}>
                  {t(`styleFilters.${key}`)}
                  <span className={styles.filterCount}>{countOf(comps, key)}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className={styles.columns} aria-hidden="true">
            <span>{t('columns.comp')}</span>
            <span>{t('columns.units')}</span>
            <span>{t('columns.avg')}</span>
            <span>{t('columns.top4')}</span>
            <span>{t('columns.top1')}</span>
            <span>{t('columns.play')}</span>
          </div>

          {tiers.map(({ tier, list }) => (
            <details key={tier} id={`tier-${tier}`} className={styles.tier} open={OPEN.includes(tier)}>
              <summary className={styles.tierHead}>
                <GradeBadge kind="tier" value={tier} />
                <h2 className={styles.tierName}>
                  {t('tierTitle', { tier })}
                  <span className={styles.count}>
                    {FILTERS.map((key) => (
                      <span key={key} data-for={key}>
                        {t('tierCount', { count: countOf(list, key) })}
                      </span>
                    ))}
                  </span>
                </h2>
                <span className={styles.tierNote}>{t(`tierNote.${tier}`)}</span>
                <span className={styles.toggle} aria-hidden="true">
                  <span className={styles.toggleShow}>{t('tierShow')}</span>
                  <span className={styles.toggleHide}>{t('tierHide')}</span>
                </span>
              </summary>
              <ul className={styles.rows}>
                {list.map((comp) => {
                  const card = compCardProps(comp, locale, styleOf(comp));
                  return (
                    <li key={comp.id} data-style={styleKey(comp)} className={styles.item}>
                      <CompRow
                        href={card.href}
                        name={card.name}
                        style={card.style}
                        tier={card.tier}
                        average={card.average}
                        top4={card.top4}
                        top1={card.top1}
                        play={card.play}
                        small={comp.n < RELIABLE}
                        splashSrc={card.splashSrc}
                        units={card.units}
                      />
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>

        <aside className={styles.aside}>
          <StatsSample />
          {popular.length ? (
            <section aria-labelledby="popular-title">
              <h2 id="popular-title" className={styles.heading}>
                {t('popularTitle')}
                <span className={styles.headingNote}>{t('popularNote')}</span>
              </h2>
              <ol className={styles.popular}>
                {popular.map((comp, index) => {
                  const carry = comp.carry ? championById.get(comp.carry) : undefined;
                  return (
                    <li key={comp.id}>
                      <Link href={`/meta/${compSlug(comp)}`} className={styles.popularRow}>
                        <span className={styles.popularRank}>{index + 1}</span>
                        {carry ? (
                          <img src={carry.icon} alt="" className={styles.popularIcon} data-cost={carry.cost} loading="lazy" decoding="async" />
                        ) : null}
                        <span className={styles.popularMain}>
                          <span className={styles.popularName}>{compName(comp, locale)}</span>
                          <span className={styles.popularTrack} aria-hidden="true">
                            <span className={styles.popularBar} style={{ inlineSize: `${Math.round((comp.pick / maxPick) * 100)}%` }} />
                          </span>
                        </span>
                        <GradeBadge kind="tier" value={comp.tier} size="sm" />
                        <span className={styles.popularValue}>
                          {format.number(comp.pick, { style: 'percent', maximumFractionDigits: 1 })}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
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
          t('dataMethod'),
          t('dataScore'),
          t('dataStyle'),
          t('dataLimits'),
        ]}
      />
    </>
  );
}
