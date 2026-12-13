import { getLocale, getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/icons/Icon';
import { CompPoster } from '@/components/meta/CompPoster';
import { AmbientArt } from '@/components/page/AmbientArt';
import { PageIntro } from '@/components/page/PageIntro';
import { Link } from '@/i18n/navigation';
import { championById, game, importDate, tr } from '@/lib/game';
import { compName, compSlug, stats, statsVisible, styleValues } from '@/lib/stats';
import styles from './page.module.css';

const TOOLS: { key: 'planner' | 'items' | 'reroll' | 'encounters'; href: string; icon: IconName; count: number }[] = [
  { key: 'planner', href: '/tools/planner', icon: 'planner', count: game.champions.length },
  { key: 'items', href: '/tools/items', icon: 'items', count: game.items.filter((i) => i.recipe).length },
  { key: 'reroll', href: '/tools/reroll', icon: 'reroll', count: game.shop.levels.length },
  { key: 'encounters', href: '/tools/encounters', icon: 'encounters', count: game.encounters.length },
];

/** Champions à débloquer, du plus cher au moins cher (les plus spectaculaires d'abord). */
const UNLOCKS = game.unlocks
  .map((u) => ({ unlock: u, champion: championById.get(u.champion)! }))
  .filter((u) => u.champion)
  .sort((a, b) => b.champion.cost - a.champion.cost || a.champion.name.fr.localeCompare(b.champion.name.fr));

const HERO_ART = championById.get('DA_AkaliKDA19')?.art ?? game.champions[0].splash;
const PATCH_ART = championById.get('DA_19_Ahri')?.art ?? game.champions[0].splash;

/**
 * Accueil, phase 1 : recherche de joueur visible mais désactivée (elle arrive avec les profils), carte du
 * patch en cours, top compos (phase 2) et déblocages tirés des données du jeu.
 */
export default async function HomePage() {
  const t = await getTranslations('home');
  const locale = await getLocale();
  const unlockableCount = game.champions.filter((c) => c.unlockable).length;
  const tm = await getTranslations('metaPage');
  // Top compos : les 8 premières du classement (tier, puis place moyenne corrigée), une seule par
  // carry pour ne pas montrer deux fois la même illustration (la page Méta les liste toutes).
  const seen = new Set<string>();
  const topComps = statsVisible
    ? stats.comps.filter((c) => c.tier !== null && (c.carry && seen.has(c.carry) ? false : (seen.add(c.carry ?? c.id), true))).slice(0, 8)
    : [];

  return (
    <>
      <AmbientArt src={HERO_ART} />
      <div className={styles.top}>
      <div className={styles.lead}>
      <PageIntro title={t('title')} intro={t('intro')} size="hero" />

      <div role="search" className={styles.search} aria-describedby="search-soon">
        <label htmlFor="riot-id" className="sr-only">
          {t('searchLabel')}
        </label>
        <input id="riot-id" className={styles.input} placeholder={t('searchPlaceholder')} disabled />
        {/* Nom accessible qui contient le texte visible (WCAG 2.5.3) : « Région EUW ». */}
        <button type="button" className={styles.region} disabled>
          <span className="sr-only">{t('regionLabel')} </span>
          EUW
        </button>
        <button type="button" className={styles.go} aria-label={t('searchButton')} disabled>
          <Icon name="search" />
        </button>
      </div>
      <p id="search-soon" className={styles.soon}>
        {t('searchSoon')}
      </p>
      </div>

      <Link href="/tools/planner" className={styles.patch}>
        <img src={PATCH_ART} alt="" className={styles.patchArt} fetchPriority="high" />
        <span className={styles.patchBody}>
          <span className={styles.badge}>{t('patch.badge')}</span>
          <span className={styles.patchTitle}>{t('patch.title', { patch: game.meta.patch })}</span>
          <span className={styles.patchSet}>
            {t('patch.set', { set: game.meta.set, name: tr(game.meta.setName, locale) })}
          </span>
          <span className={styles.patchFacts}>
            {t('patch.facts', {
              champions: game.champions.length,
              traits: game.traits.length,
              unlockables: unlockableCount,
            })}
          </span>
          <span className={styles.patchCta}>{t('patch.cta')}</span>
          <span className={styles.patchDate}>{t('patch.updated', { date: importDate(locale) })}</span>
        </span>
      </Link>
      </div>

      {topComps.length ? (
        <section className={styles.section} aria-labelledby="top-comps-title">
          <h2 id="top-comps-title" className={styles.heading}>
            {t('topComps.title')}
          </h2>
          <ul className={styles.rail}>
            {topComps.map((comp) => {
              const carry = comp.carry ? championById.get(comp.carry) : undefined;
              return (
                <li key={comp.id} className={styles.railItem}>
                  <CompPoster
                    href={`/meta/${compSlug(comp)}`}
                    name={compName(comp, locale)}
                    style={tm(`styles.${comp.style}`, styleValues(comp))}
                    tier={comp.tier!}
                    average={comp.avg}
                    art={carry?.art ?? carry?.splash ?? game.champions[0].splash}
                  />
                </li>
              );
            })}
          </ul>
          <Link href="/meta" className={styles.more}>
            {t('topComps.more')}
          </Link>
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="unlocks-title">
        <h2 id="unlocks-title" className={styles.heading}>
          {t('unlocks.title')}
        </h2>
        <ul className={styles.rail}>
          {UNLOCKS.slice(0, 8).map(({ unlock, champion }) => (
            <li key={champion.id} className={styles.railItem}>
              <Link
                href={`/tools/encounters#${champion.id}`}
                className={styles.unlock}
                data-cost={champion.cost}
              >
                <img
                  src={champion.art ?? champion.splash}
                  alt=""
                  className={styles.unlockArt}
                  loading="lazy"
                  decoding="async"
                />
                <span className={styles.cost}>{t('unlocks.cost', { cost: champion.cost })}</span>
                <span className={styles.unlockBody}>
                  <span className={styles.unlockName}>{tr(champion.name, locale)}</span>
                  <span className={styles.unlockText}>{tr(unlock.conditions[0].description, locale)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/tools/encounters#unlocks" className={styles.more}>
          {t('unlocks.more', { count: UNLOCKS.length })}
        </Link>
      </section>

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
                <span className={styles.toolStat}>
                  {t(`tools.${tool.key}.stat`, { count: tool.count, max: tool.count })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
