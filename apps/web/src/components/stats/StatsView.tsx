import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import perf from '@/components/charte/perf.module.css';
import { AmbientArt } from '@/components/page/AmbientArt';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { Link } from '@/i18n/navigation';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { averageTone } from '@/lib/perf';
import { championName, RELIABLE, stats, unlockById } from '@/lib/stats';
import { StatsSample } from './StatsSample';
import { StatsTable, type StatsRow } from './StatsTable';
import styles from './StatsView.module.css';

export const CATEGORIES = ['champions', 'items', 'traits', 'emblems', 'unlocks'] as const;
export type Category = (typeof CATEGORIES)[number];

const TEXT = { gold: perf.textGold, violet: perf.textViolet, blue: perf.textBlue, faint: perf.textFaint };
const ITEM_KINDS = ['standard', 'emblem', 'radiant', 'artifact', 'component', 'other'] as const;
const ART: Record<Category, string> = {
  champions: 'DA_Kayle19',
  items: 'DA_Jinx19',
  traits: 'DA_19_Ahri',
  emblems: 'DA_Mel19',
  unlocks: 'DA_Smeech19',
};

export const categoryHref = (c: Category) => (c === 'champions' ? '/stats' : `/stats/${c}`);

/** Lignes du classement d'une catégorie et filtres proposés, dans la langue de la page. */
async function rowsFor(category: Category, locale: string) {
  const t = await getTranslations('statsPage');
  const costs = (list: { cost?: number }[]) =>
    [...new Set(list.map((r) => r.cost!))].sort((a, b) => a - b).map((c) => ({ id: String(c), label: t('cost', { cost: c }) }));

  if (category === 'champions' || category === 'unlocks') {
    const rows: StatsRow[] = stats.units
      .map((u) => ({ u, c: championById.get(u.id) }))
      .filter(({ c }) => c && (category === 'champions' || c.unlockable))
      .map(({ u, c }) => {
        const unlock = unlockById.get(u.id);
        return {
          id: u.id,
          name: tr(c!.name, locale),
          icon: c!.icon,
          cost: c!.cost,
          group: String(c!.cost),
          sub:
            category === 'unlocks' && unlock
              ? tr(unlock.conditions[0].description, locale)
              : t('cost', { cost: c!.cost }),
          n: u.n,
          avg: u.avg,
          top4: u.top4,
          win: u.win,
          pick: u.pick,
        };
      });
    return { rows, filters: costs(rows) };
  }

  if (category === 'traits') {
    const rows: StatsRow[] = stats.traits.flatMap((s) => {
      const trait = traitById.get(s.id);
      if (!trait) return [];
      return s.tiers.map((tier) => ({
        id: `${s.id}-${tier.units}`,
        name: `${tr(trait.name, locale)}${trait.unique ? '' : ` ${tier.units}`}`,
        icon: trait.icon,
        group: trait.unique ? 'unique' : 'team',
        sub: trait.unique ? undefined : t('traitTier', { units: tier.units }),
        n: tier.n,
        avg: tier.avg,
        top4: tier.top4,
        win: tier.win,
        pick: tier.pick,
      }));
    });
    return { rows, filters: [] };
  }

  const kindOf = (id: string) => itemById.get(id)?.kind ?? 'other';
  const rows: StatsRow[] = stats.items
    .filter((i) => (category === 'emblems' ? kindOf(i.id) === 'emblem' : true))
    .map((i) => {
      const item = itemById.get(i.id);
      const holder = i.holders[0];
      const trait = item?.trait ? traitById.get(item.trait) : undefined;
      const parts = [
        category === 'items' ? t(`kinds.${kindOf(i.id)}`) : trait ? tr(trait.name, locale) : null,
        holder ? championName(holder.id, locale) : null,
      ].filter(Boolean);
      return {
        id: i.id,
        name: item ? tr(item.name, locale) : i.id,
        icon: item?.icon ?? '',
        group: kindOf(i.id),
        sub: parts.join(' · ') || undefined,
        n: i.n,
        avg: i.avg,
        top4: i.top4,
        win: i.win,
        pick: i.pick,
      };
    })
    .filter((r) => r.icon);
  const present = new Set(rows.map((r) => r.group));
  const filters =
    category === 'items'
      ? ITEM_KINDS.filter((k) => present.has(k)).map((k) => ({ id: k, label: t(`kinds.${k}`) }))
      : [];
  return { rows, filters };
}

/** Page Stats d'une catégorie : onglets de catégories, podium des 3 meilleures places moyennes, classement. */
export async function StatsView({ category }: { category: Category }) {
  const t = await getTranslations('statsPage');
  const locale = await getLocale();
  const format = await getFormatter();
  const { rows, filters } = await rowsFor(category, locale);
  const podium = rows
    .filter((r) => r.n >= RELIABLE)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 3);
  const art = championById.get(ART[category])?.art ?? game.champions[0].splash;
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });
  const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

  return (
    <>
      <AmbientArt src={art} />
      <PageIntro title={t('title')} intro={t('intro', { games: format.number(stats.meta.games) })} size="hero">
        <StatsSample />
      </PageIntro>

      <nav className={styles.categories} aria-label={t('categoriesLabel')}>
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            href={categoryHref(c)}
            className={styles.category}
            aria-current={c === category ? 'page' : undefined}
          >
            {t(`categories.${c}`)}
          </Link>
        ))}
      </nav>

      {podium.length ? (
        <section className={styles.section} aria-labelledby="podium-title">
          <h2 id="podium-title" className={styles.heading}>
            {t('podiumTitle')}
            <span className={styles.headingNote}>{t('podiumNote', { count: RELIABLE })}</span>
          </h2>
          <ol className={styles.podium}>
            {podium.map((r, index) => (
              <li key={r.id} className={styles.step} data-rank={index + 1}>
                <span className={styles.stepRank}>{index + 1}</span>
                <img src={r.icon} alt="" className={styles.stepIcon} data-cost={r.cost} loading="lazy" decoding="async" />
                <span className={styles.stepName}>{r.name}</span>
                {r.sub ? <span className={styles.stepSub}>{r.sub}</span> : null}
                <span className={`${styles.stepAvg} ${TEXT[averageTone(r.avg)]}`}>{format.number(r.avg, two)}</span>
                <span className={styles.stepFacts}>
                  {format.number(r.top4, { style: 'percent' })} {t('sort.top4')} · {t('games', { count: format.number(r.n) })}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="ranking-title">
        <h2 id="ranking-title" className={styles.heading}>
          {t('rankingTitle')}
        </h2>
        <StatsTable rows={rows} filters={filters} reliable={RELIABLE} />
      </section>

      <DataNotes
        title={t('dataTitle')}
        notes={[
          t('dataSample', { games: format.number(stats.meta.games), from: date(stats.meta.from), to: date(stats.meta.to) }),
          t('dataCount'),
          t('dataBias'),
          t('dataAugments'),
        ]}
      />
    </>
  );
}
