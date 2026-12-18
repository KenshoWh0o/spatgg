import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { compTableClass } from '@/components/meta/CompRow';
import { LowTiers } from '@/components/meta/LowTiers';
import { MetaGroup } from '@/components/meta/MetaGroup';
import { MetaSearch } from '@/components/meta/MetaSearch';
import { ComingSoon } from '@/components/page/ComingSoon';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { game } from '@/lib/game';
import { isLowGroup, metaGroups, metaTranslator, STYLE_FILTERS } from '@/lib/meta-list';
import { stats, statsVisible } from '@/lib/stats';
import styles from './page.module.css';

/** Tris proposés par les en-têtes de colonnes (cahier des charges : placement moyen, top 4, victoire, popularité). */
const SORTS = ['avg', 'top4', 'win', 'play'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('metaPage');
  return { title: t('title') };
}

/**
 * Méta : les compos détectées dans nos parties. La liste d'abord : titre, portée de l'échantillon en une
 * phrase, recherche et filtres, puis les tiers, chacun sous sa lettre géante (colonne collante sur
 * ordinateur, en-tête collant sur mobile). La page n'envoie que S, A et B ; C, D et les compos peu jouées
 * arrivent quand on les demande (LowTiers). Triée autrement que par place moyenne, la liste n'est plus rangée
 * par tier : les groupes s'effacent (display: contents) et le CSS ordonne les lignes avec leurs rangs.
 */
export default async function Page() {
  const t = await getTranslations('metaPage');
  if (!statsVisible) return <ComingSoon title={t('title')} />;
  const locale = await getLocale();
  const format = await getFormatter();
  const comps = stats.comps;
  const groups = metaGroups(comps, locale, metaTranslator(locale));
  const lowCount = groups.filter((group) => isLowGroup(group.tier)).reduce((sum, group) => sum + group.rows.length, 0);
  // Plage de dates d'un seul tenant (« 6–12 décembre ») : espaces insécables, et pas de coupure après le tiret.
  const dates = format
    .dateTimeRange(new Date(stats.meta.from), new Date(stats.meta.to), { day: 'numeric', month: 'long' })
    .replace(/\s/g, '\u00a0')
    .replace(/–/g, '–\u2060');
  return (
    <div className={`${styles.page} ${compTableClass}`}>
      <PageIntro title={t('title')} intro={t('scope', { patch: game.meta.patch, count: stats.meta.games, dates })} />

      <div className={styles.toolbar}>
        <MetaSearch />
        <fieldset className={styles.filter}>
          <legend className="sr-only">{t('styleFilter')}</legend>
          {STYLE_FILTERS.map((key) => (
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

          {/* --rank-end : un rang de plus que la dernière compo (la ligne de chargement des tiers bas reste en bas). */}
          <div className={styles.groups} style={{ '--rank-end': comps.length + 1 } as CSSProperties}>
            {groups
              .filter((group) => !isLowGroup(group.tier))
              .map((group) => (
                <MetaGroup key={group.tier} group={group} />
              ))}
            {lowCount ? <LowTiers /> : null}
          </div>

          {lowCount ? (
            // autoComplete="off" : le navigateur ne recoche pas la case au rechargement (les lignes ne seraient pas là).
            <label className={styles.more} data-meta-more="">
              <input type="checkbox" className={styles.moreInput} autoComplete="off" />
              <span className={styles.moreShow}>{t('lowShow', { count: lowCount })}</span>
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
