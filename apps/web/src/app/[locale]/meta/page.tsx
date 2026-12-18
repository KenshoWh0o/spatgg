import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import { CompRow, compTableClass } from '@/components/meta/CompRow';
import { MetaSearch } from '@/components/meta/MetaSearch';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { game } from '@/lib/game';
import { TIERS, type Tier } from '@/lib/perf';
import { normalizeSearch } from '@/lib/search';
import { compCardProps, compTeamCode, RELIABLE, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

/** Filtres de style : une clé par bouton radio, lue par le CSS de la page (aucun script). */
const FILTERS = ['all', 'level8', 'level9', 'reroll', 'hybrid'] as const;
type StyleKey = Exclude<(typeof FILTERS)[number], 'all'>;

const styleKey = (comp: Comp): StyleKey =>
  comp.style === 'level' ? (comp.level >= 9 ? 'level9' : 'level8') : comp.style;

/** Tris proposés par les en-têtes de colonnes (cahier des charges : placement moyen, top 4, victoire, popularité). */
const SORTS = ['avg', 'top4', 'win', 'play'] as const;

/** Groupes de la liste : un par tier, puis les compos trop rares. C, D et rares s'affichent au clic ou en recherche. */
type Group = Tier | 'rare';
const LOW: Group[] = ['C', 'D', 'rare'];

/**
 * Rang de chaque compo pour les tris autres que la place moyenne. Trié autrement, la liste n'est plus rangée
 * par tier : les groupes s'effacent (display: contents) et le CSS ordonne les lignes avec ces rangs.
 */
function sortRanks(comps: Comp[]) {
  const rank = (score: (c: Comp) => number) =>
    new Map([...comps].sort((a, b) => score(b) - score(a)).map((c, index) => [c.id, index + 1]));
  const byTop4 = rank((c) => c.top4);
  const byWin = rank((c) => c.win);
  const byPlay = rank((c) => c.pick);
  return (comp: Comp) =>
    ({
      '--by-top4': byTop4.get(comp.id),
      '--by-win': byWin.get(comp.id),
      '--by-play': byPlay.get(comp.id),
    }) as CSSProperties;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/**
 * Méta : les compos détectées dans nos parties. La liste d'abord : titre, portée de l'échantillon en une
 * phrase, recherche et filtres, puis les tiers, chacun sous sa lettre géante (colonne collante sur
 * ordinateur, en-tête collant sur mobile).
 */
export default async function Page() {
  const t = await getTranslations('metaPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const locale = await getLocale();
  const format = await getFormatter();
  const comps = stats.comps;
  const ranks = sortRanks(comps);
  const groups = ([...TIERS, 'rare'] as Group[])
    .map((tier) => ({ tier, comps: comps.filter((c) => (c.tier ?? 'rare') === tier) }))
    .filter((group) => group.comps.length > 0);
  const low = comps.filter((c) => LOW.includes(c.tier ?? 'rare'));
  // Plage de dates d'un seul tenant (« 6–12 décembre ») : espaces insécables, et pas de coupure après le tiret.
  const dates = format
    .dateTimeRange(new Date(stats.meta.from), new Date(stats.meta.to), { day: 'numeric', month: 'long' })
    .replace(/\s/g, '\u00a0')
    .replace(/–/g, '–\u2060');
  const meta = (comp: Comp) =>
    t('rowMeta', { style: t(`stylePill.${comp.style}`, styleValues(comp)), contest: t(`contestInline.${comp.contest}`) });

  return (
    <div className={`${styles.page} ${compTableClass}`}>
      <PageIntro title={t('title')} intro={t('scope', { patch: game.meta.patch, count: stats.meta.games, dates })} />

      <div className={styles.toolbar}>
        <MetaSearch />
        <fieldset className={styles.filter}>
          <legend className="sr-only">{t('styleFilter')}</legend>
          {FILTERS.map((key) => (
            <label key={key} className={styles.chipOption}>
              <input type="radio" name="style" value={key} defaultChecked={key === 'all'} className={styles.chipInput} />
              <span className={styles.chip}>{t(`styleFilters.${key}`)}</span>
            </label>
          ))}
        </fieldset>
      </div>

      {comps.length === 0 ? (
        <p className={styles.empty}>{t('empty')}</p>
      ) : (
        <div className={styles.list}>
          <p className={styles.legend}>{t('marginNote')}</p>
          <fieldset className={styles.columns}>
            <legend className="sr-only">{t('sortLabel')}</legend>
            <span className={styles.sortTitle} aria-hidden="true">
              {t('sortLabel')}
            </span>
            <span className={styles.headComp} aria-hidden="true">
              {t('columns.comp')}
            </span>
            <span className={styles.headUnits} aria-hidden="true">
              {t('columns.units')}
            </span>
            {SORTS.map((key) => (
              <label key={key} className={styles.sortOption} data-sort={key}>
                <input type="radio" name="sort" value={key} defaultChecked={key === 'avg'} className={styles.chipInput} />
                <span className={styles.sortLabel}>{t(`columns.${key}`)}</span>
              </label>
            ))}
            <span className={styles.headCode} aria-hidden="true">
              {t('columns.code')}
            </span>
          </fieldset>

          <div className={styles.groups}>
            {groups.map((group) => (
              <div
                key={group.tier}
                id={`tier-${group.tier}`}
                className={styles.group}
                data-group={group.tier}
                data-tier={group.tier}
                data-styles={[...new Set(group.comps.map(styleKey))].join(' ')}
              >
                <div className={styles.tierHead}>
                  <h2 className={styles.tierTitle}>
                    {group.tier === 'rare' ? (
                      t('rareShort')
                    ) : (
                      <>
                        <span className={styles.letter} data-tier={group.tier} aria-hidden="true">
                          {group.tier}
                        </span>
                        <span className="sr-only">{t('tierTitle', { tier: group.tier })}</span>
                      </>
                    )}
                  </h2>
                  <p className={styles.tierNote}>{group.tier === 'rare' ? t('rareNote') : t(`tierNote.${group.tier}`)}</p>
                </div>
                <ul className={styles.rows}>
                  {group.comps.map((comp) => {
                    const row = compCardProps(comp, locale);
                    const search = normalizeSearch(
                      [row.name, ...row.units.map((u) => u.name), ...row.traits.map((x) => x.name)].join(' '),
                    );
                    return (
                      <li
                        key={comp.id}
                        className={styles.item}
                        data-tier={group.tier}
                        data-tier-label={group.tier === 'rare' ? undefined : t('tierTitle', { tier: group.tier })}
                        data-style={styleKey(comp)}
                        data-search={search}
                        style={ranks(comp)}
                      >
                        <CompRow {...row} meta={meta(comp)} small={comp.n < RELIABLE} code={compTeamCode(comp)} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {low.length ? (
            <label className={styles.more}>
              <input type="checkbox" className={styles.moreInput} />
              <span className={styles.moreShow}>{t('lowShow', { count: low.length })}</span>
              <span className={styles.moreHide}>{t('lowHide')}</span>
            </label>
          ) : null}
        </div>
      )}

      <DataNotes
        title={t('dataTitle')}
        notes={[
          t('dataSample', {
            games: format.number(stats.meta.games),
            from: format.dateTime(new Date(stats.meta.from), { day: 'numeric', month: 'long' }),
            to: format.dateTime(new Date(stats.meta.to), { day: 'numeric', month: 'long' }),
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
