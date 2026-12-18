import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import type { Comp } from '@spatgg/stats';
import perf from '@/components/charte/perf.module.css';
import { Icon, type IconName } from '@/components/icons/Icon';
import { CompRow, compTableClass } from '@/components/meta/CompRow';
import { AmbientArt } from '@/components/page/AmbientArt';
import { PageIntro } from '@/components/page/PageIntro';
import { HomeSearch } from '@/components/search/HomeSearch';
import { Link } from '@/i18n/navigation';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { patchCard, patchDay } from '@/lib/patch';
import { averageTone } from '@/lib/perf';
import { championName, compCardProps, compTeamCode, RELIABLE, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };

const TOOLS: { key: 'planner' | 'items' | 'reroll' | 'encounters'; href: string; icon: IconName }[] = [
  { key: 'planner', href: '/tools/planner', icon: 'planner' },
  { key: 'items', href: '/tools/items', icon: 'items' },
  { key: 'reroll', href: '/tools/reroll', icon: 'reroll' },
  { key: 'encounters', href: '/tools/encounters', icon: 'encounters' },
];

/** Colonnes de chiffres de l'en-tête du tableau des compos : zone de la grille de CompRow, puis texte. */
const COLUMNS = [
  ['average', 'avg'],
  ['top4', 'top4'],
  ['win', 'win'],
  ['play', 'play'],
] as const;

const HERO_ART = championById.get('DA_AkaliKDA19')?.art ?? game.champions[0].splash;

/** Compos et emblèmes montrés sur l'accueil. */
const TOP_COMPS = 5;
const TOP_EMBLEMS = 4;

/**
 * Accueil : un grand champ qui ouvre la recherche, la carte du patch (notes officielles de Riot, et le patch sur
 * lequel portent nos stats s'il y en a un plus récent), les premières compos de la méta en lignes de tableau
 * (comme sur la page Méta, avec le code d'équipe), les emblèmes du moment et les outils.
 */
export default async function HomePage() {
  const t = await getTranslations('home');
  const tm = await getTranslations('metaPage');
  const ts = await getTranslations('statsPage');
  const tu = await getTranslations('ui');
  const locale = await getLocale();
  const format = await getFormatter();
  const card = patchCard(game.meta);
  const lastUpdate = card.updates.at(-1);
  // Plage de dates d'un seul tenant (« 6–12 décembre »), comme sur la page Méta.
  const dates = format
    .dateTimeRange(new Date(stats.meta.from), new Date(stats.meta.to), { day: 'numeric', month: 'long' })
    .replace(/\s/g, ' ')
    .replace(/–/g, '–⁠');
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

  // Les premières compos de la page Méta, dans le même ordre (tier, puis place moyenne affichée).
  const topComps = statsVisible ? stats.comps.filter((c) => c.tier !== null).slice(0, TOP_COMPS) : [];
  const rowMeta = (comp: Comp) =>
    tm('rowMeta', { style: tm(`stylePill.${comp.style}`, styleValues(comp)), contest: tm(`contestInline.${comp.contest}`) });

  // Emblèmes du moment : les mieux placés parmi ceux qui ont assez de parties pour être fiables.
  const emblems = statsVisible
    ? stats.items
        .filter((i) => itemById.get(i.id)?.kind === 'emblem' && i.n >= RELIABLE)
        .sort((a, b) => a.avg - b.avg)
        .slice(0, TOP_EMBLEMS)
    : [];

  return (
    <>
      <AmbientArt src={HERO_ART} />
      <div className={styles.top}>
        <div>
          <PageIntro
            title={t('title')}
            intro={statsVisible ? t('intro', { count: stats.meta.games }) : undefined}
            size="hero"
          />
          <HomeSearch label={t('search')} />
        </div>

        <div className={styles.patchBlock}>
          <a href={tr(card.url, locale)} className={styles.patch}>
            <span className={styles.badge}>{t('patch.badge')}</span>
            <span className={styles.patchTitle}>{t('patch.title', { patch: card.patch })}</span>
            <span className={styles.patchSet}>
              {t('patch.set', { set: game.meta.set, name: tr(game.meta.setName, locale) })}
            </span>
            <span className={styles.patchFacts}>
              {t('patch.published', { date: patchDay(card.published, locale) })}
              {lastUpdate
                ? ` ${t('patch.updates', { count: card.updates.length, last: patchDay(lastUpdate, locale) })}`
                : null}
            </span>
            <span className={styles.patchCta}>{t('patch.cta')}</span>
          </a>
          {card.statsPatch && statsVisible ? (
            <p className={styles.patchNote}>{t('patch.statsOn', { patch: card.statsPatch, dates })}</p>
          ) : null}
        </div>
      </div>

      {topComps.length ? (
        <section className={`${styles.section} ${styles.topComps} ${compTableClass}`} aria-labelledby="top-comps-title">
          <div className={styles.sectionHead}>
            <h2 id="top-comps-title" className={styles.heading}>
              {t('topComps.title', { patch: game.meta.patch })}
            </h2>
            <span className={styles.sectionNote}>{tm('rank')}</span>
          </div>
          {/* En-tête des colonnes, pour les yeux seulement : chaque chiffre de ligne porte déjà son nom. */}
          <div className={styles.columns} aria-hidden="true">
            <span data-area="main">{tm('columns.comp')}</span>
            <span data-area="units">{tm('columns.units')}</span>
            {COLUMNS.map(([area, key]) => (
              <span key={area} data-area={area}>
                {tm(`columns.${key}`)}
              </span>
            ))}
            <span data-area="copy">{tm('columns.code')}</span>
          </div>
          <ol className={styles.comps}>
            {topComps.map((comp) => (
              <li key={comp.id} className={styles.comp} data-tier={comp.tier}>
                <span className={styles.tier} aria-hidden="true">
                  {comp.tier}
                </span>
                <span className="sr-only">{tm('tierTitle', { tier: comp.tier! })}</span>
                <CompRow
                  {...compCardProps(comp, locale)}
                  meta={rowMeta(comp)}
                  small={comp.n < RELIABLE}
                  code={compTeamCode(comp)}
                />
              </li>
            ))}
          </ol>
          <Link href="/meta" className={styles.more}>
            {t('topComps.more')}
          </Link>
        </section>
      ) : null}

      <div className={styles.lower}>
        {emblems.length ? (
          <section className={styles.section} aria-labelledby="emblems-title">
            <div className={styles.sectionHead}>
              <h2 id="emblems-title" className={styles.heading}>
                {t('emblems.title')}
              </h2>
              <span className={styles.sectionNote}>{t('emblems.note', { patch: game.meta.patch })}</span>
            </div>
            <ul className={styles.emblems}>
              {emblems.map((emblem) => {
                const item = itemById.get(emblem.id)!;
                const trait = item.trait ? traitById.get(item.trait) : undefined;
                const holder = emblem.holders[0];
                const name = tr(item.name, locale);
                return (
                  <li key={emblem.id}>
                    <Link href={`/stats/emblems?q=${encodeURIComponent(name)}`} className={styles.emblem}>
                      <img
                        src={item.icon}
                        alt=""
                        className={styles.emblemIcon}
                        data-tip={`item:${emblem.id}`}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className={styles.emblemText}>
                        <span className={styles.emblemName}>{trait ? tr(trait.name, locale) : name}</span>
                        {holder ? (
                          <span className={styles.emblemSub}>{ts('holder', { unit: championName(holder.id, locale) })}</span>
                        ) : null}
                      </span>
                      <span className={`${styles.emblemValue} ${TEXT[averageTone(emblem.avg)]}`}>
                        <span className="sr-only">{tu('avgPlacement')} </span>
                        {format.number(emblem.avg, two)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link href="/emblems" className={styles.more}>
              {t('emblems.link')}
            </Link>
          </section>
        ) : null}

        <section className={styles.section} aria-labelledby="tools-title">
          <h2 id="tools-title" className={styles.heading}>
            {t('toolsTitle')}
          </h2>
          <ul className={styles.tools}>
            {TOOLS.map((tool) => (
              <li key={tool.key}>
                <Link href={tool.href} className={styles.tool}>
                  <span className={styles.toolIcon}>
                    <Icon name={tool.icon} />
                  </span>
                  <span className={styles.toolTitle}>{t(`tools.${tool.key}.title`)}</span>
                  <span className={styles.toolText}>{t(`tools.${tool.key}.text`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
