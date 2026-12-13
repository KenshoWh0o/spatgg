import { getLocale, getTranslations } from 'next-intl/server';
import { Icon, type IconName } from '@/components/icons/Icon';
import { CompPoster } from '@/components/meta/CompPoster';
import { AmbientArt } from '@/components/page/AmbientArt';
import { PageIntro } from '@/components/page/PageIntro';
import { Link } from '@/i18n/navigation';
import { championById, game, tr } from '@/lib/game';
import { compName, compSlug, stats, statsVisible } from '@/lib/stats';
import styles from './page.module.css';

const TOOLS: { key: 'planner' | 'items' | 'reroll' | 'encounters'; href: string; icon: IconName }[] = [
  { key: 'planner', href: '/tools/planner', icon: 'planner' },
  { key: 'items', href: '/tools/items', icon: 'items' },
  { key: 'reroll', href: '/tools/reroll', icon: 'reroll' },
  { key: 'encounters', href: '/tools/encounters', icon: 'encounters' },
];

const HERO_ART = championById.get('DA_AkaliKDA19')?.art ?? game.champions[0].splash;

/**
 * Date AAAA-MM-JJ des notes de patch, lue en UTC pour ne pas changer de jour selon le fuseau.
 * En français, le premier du mois s'écrit « 1er » (Intl écrit « 1 »).
 */
const day = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .formatToParts(new Date(`${date}T00:00:00Z`))
    .map((p) => (p.type === 'day' && p.value === '1' && locale === 'fr' ? '1er' : p.value))
    .join('');

/**
 * Accueil (maquette accueil) : recherche de joueur visible mais désactivée (elle arrive avec les profils),
 * carte du patch en cours (dates et lien vers les notes officielles de Riot), top compos du patch, outils.
 */
export default async function HomePage() {
  const t = await getTranslations('home');
  const locale = await getLocale();
  const tm = await getTranslations('metaPage');
  const notes = game.meta.patchNotes;
  const lastUpdate = notes.updates.at(-1);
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
        <div>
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

        <a href={tr(notes.url, locale)} className={styles.patch}>
          <span className={styles.badge}>{t('patch.badge')}</span>
          <span className={styles.patchTitle}>{t('patch.title', { patch: game.meta.patch })}</span>
          <span className={styles.patchSet}>
            {t('patch.set', { set: game.meta.set, name: tr(game.meta.setName, locale) })}
          </span>
          <span className={styles.patchFacts}>
            {lastUpdate
              ? t('patch.updated', { released: day(notes.released, locale), updated: day(lastUpdate, locale) })
              : t('patch.released', { released: day(notes.released, locale) })}
          </span>
          <span className={styles.patchCta}>{t('patch.cta')}</span>
        </a>
      </div>

      {topComps.length ? (
        <section className={styles.section} aria-labelledby="top-comps-title">
          <div className={styles.sectionHead}>
            <h2 id="top-comps-title" className={styles.heading}>
              {t('topComps.title')}
            </h2>
            <span className={styles.sectionNote}>{tm('rank')}</span>
          </div>
          <ul className={styles.rail}>
            {topComps.map((comp) => {
              const carry = comp.carry ? championById.get(comp.carry) : undefined;
              return (
                <li key={comp.id} className={styles.railItem}>
                  <CompPoster
                    href={`/meta/${compSlug(comp)}`}
                    name={compName(comp, locale)}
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
    </>
  );
}
