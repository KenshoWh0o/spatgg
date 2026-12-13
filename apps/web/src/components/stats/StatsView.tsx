import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { AmbientArt } from '@/components/page/AmbientArt';
import { DataNotes } from '@/components/page/DataNotes';
import { PageIntro } from '@/components/page/PageIntro';
import { Link } from '@/i18n/navigation';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { championName, RELIABLE, stats, unlockById } from '@/lib/stats';

const unitStats = new Map(stats.units.map((u) => [u.id, u]));
const itemStats = new Map(stats.items.map((i) => [i.id, i]));
const EXTRAS = 3;
import { StatsPodium, type PodiumEntry } from './StatsPodium';
import { StatsSample } from './StatsSample';
import { StatsTable, type StatsRow } from './StatsTable';
import styles from './StatsView.module.css';

export const CATEGORIES = ['champions', 'items', 'traits', 'emblems', 'unlocks'] as const;
export type Category = (typeof CATEGORIES)[number];

const ITEM_KINDS = ['standard', 'emblem', 'radiant', 'artifact', 'component', 'other'] as const;
const ART: Record<Category, string> = {
  champions: 'DA_Kayle19',
  items: 'DA_Jinx19',
  traits: 'DA_19_Ahri',
  emblems: 'DA_Mel19',
  unlocks: 'DA_Smeech19',
};

/** Carte du podium : illustration des champions, et ce qui accompagne l'élément le plus souvent. */
function podiumEntry(
  category: Category,
  r: StatsRow,
  locale: string,
  t: Awaited<ReturnType<typeof getTranslations<'statsPage'>>>,
): PodiumEntry {
  const champion = (id: string) => {
    const c = championById.get(id);
    return c ? { id, name: tr(c.name, locale), icon: c.icon, cost: c.cost } : null;
  };
  let extras: PodiumEntry['extras'] = { label: '', icons: [] };
  if (category === 'champions' || category === 'unlocks') {
    const icons = (unitStats.get(r.id)?.items ?? []).flatMap((i) => {
      const item = itemById.get(i.id);
      return item ? [{ id: i.id, name: tr(item.name, locale), icon: item.icon }] : [];
    });
    extras = { label: t('podiumItems'), icons: icons.slice(0, EXTRAS) };
  } else if (category === 'traits') {
    const traitId = r.id.slice(0, r.id.lastIndexOf('-'));
    const members = game.champions.filter((c) => c.traits.includes(traitId)).sort((a, b) => a.cost - b.cost);
    const icons = members.flatMap((c) => champion(c.id) ?? []);
    extras = { label: t('podiumUnits'), icons: icons.slice(0, EXTRAS + 1) };
    // Illustration : le champion le plus cher du trait qui en a une.
    const art = [...members].reverse().find((c) => c.art)?.art;
    return { ...r, art, extras };
  } else {
    const icons = (itemStats.get(r.id)?.holders ?? []).flatMap((h) => champion(h.id) ?? []);
    extras = { label: t('podiumHolders'), icons: icons.slice(0, EXTRAS) };
  }
  const art = category === 'champions' || category === 'unlocks' ? championById.get(r.id)?.art : null;
  return { ...r, art, extras };
}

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
    // Une ligne par palier activé (cahier : « stats par palier activé »). Les parties arrivent groupées par
    // nombre exact d'unités ; chaque plateau n'a qu'un nombre par trait, donc la fusion est exacte (moyennes
    // pondérées par le nombre de parties). Un nombre dont le style observé ne correspond pas au palier connu
    // garde sa propre ligne (palier absent des données du jeu).
    const rows: StatsRow[] = stats.traits.flatMap((s) => {
      const trait = traitById.get(s.id);
      if (!trait) return [];
      const groups = new Map<string, { from: number; to: number; tiers: typeof s.tiers }>();
      for (const tier of s.tiers) {
        const known = [...trait.tiers].reverse().find((x) => x.minUnits <= tier.units);
        const from = known && known.style === tier.style ? known.minUnits : tier.units;
        const key = String(from);
        const group = groups.get(key) ?? { from, to: tier.units, tiers: [] };
        group.to = Math.max(group.to, tier.units);
        group.tiers.push(tier);
        groups.set(key, group);
      }
      return [...groups.values()].map(({ from, to, tiers }) => {
        const n = tiers.reduce((sum, x) => sum + x.n, 0);
        const mean = (pick: (x: (typeof tiers)[number]) => number) =>
          tiers.reduce((sum, x) => sum + pick(x) * x.n, 0) / n;
        const unit = trait.countsStars ? 'stars' : 'units';
        return {
          id: `${s.id}-${from}`,
          name: `${tr(trait.name, locale)}${trait.unique ? '' : ` ${from}`}`,
          icon: trait.icon,
          group: trait.unique ? 'unique' : 'team',
          sub: trait.unique
            ? undefined
            : from === to
              ? t('traitTier', { unit, units: from })
              : t('traitTierRange', { unit, from, to }),
          n,
          avg: mean((x) => x.avg),
          top4: mean((x) => x.top4),
          win: mean((x) => x.win),
          pick: tiers.reduce((sum, x) => sum + x.pick, 0),
        };
      });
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
  // Un trait unique reprend les chiffres de son champion : le podium des traits ne garde que les traits
  // d'équipe, et un seul palier par trait (le meilleur).
  const seen = new Set<string>();
  const podium = rows
    .filter((r) => r.n >= RELIABLE && (category !== 'traits' || r.group === 'team'))
    .sort((a, b) => a.avg - b.avg)
    .filter((r) => {
      const key = category === 'traits' ? r.id.slice(0, r.id.lastIndexOf('-')) : r.id;
      return seen.has(key) ? false : (seen.add(key), true);
    })
    .slice(0, 3)
    .map((r) => podiumEntry(category, r, locale, t));
  const art = championById.get(ART[category])?.art ?? game.champions[0].splash;
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });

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
            <span className={styles.headingNote}>
              {t(category === 'traits' ? 'podiumNoteTraits' : 'podiumNote', { count: RELIABLE })}
            </span>
          </h2>
          <StatsPodium entries={podium} />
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
