import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { DataNotes } from '@/components/page/DataNotes';
import { Link } from '@/i18n/navigation';
import { championById, game, itemById, traitById, tr } from '@/lib/game';
import { championName, RELIABLE, stats, unlockById } from '@/lib/stats';
import { StatsTable, type StatsRow } from './StatsTable';
import styles from './StatsView.module.css';

/** Catégories dans l'ordre du cahier des charges et de la maquette : les objets d'abord (adresse /stats). */
export const CATEGORIES = ['items', 'champions', 'traits', 'emblems', 'unlocks'] as const;
export type Category = (typeof CATEGORIES)[number];
export const DEFAULT_CATEGORY: Category = 'items';

const ITEM_KINDS = ['standard', 'emblem', 'radiant', 'artifact', 'component', 'other'] as const;
export const categoryHref = (c: Category) => (c === DEFAULT_CATEGORY ? '/stats' : `/stats/${c}`);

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
          tip: `unit:${u.id}`,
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
          tip: `trait:${s.id}`,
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
        category === 'items' ? null : trait ? tr(trait.name, locale) : null,
        holder ? t('holder', { unit: championName(holder.id, locale) }) : null,
      ].filter(Boolean);
      return {
        id: i.id,
        name: item ? tr(item.name, locale) : i.id,
        icon: item?.icon ?? '',
        tip: `item:${i.id}`,
        group: kindOf(i.id),
        sub: parts.join(', ') || undefined,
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

/**
 * Page Stats d'une catégorie : titre et échantillon, puis le classement (StatsTable) avec, à sa gauche sur
 * ordinateur, les catégories et les filtres ; les notes sur les données sous le tableau.
 */
export async function StatsView({ category }: { category: Category }) {
  const t = await getTranslations('statsPage');
  const tm = await getTranslations('metaPage');
  const locale = await getLocale();
  const format = await getFormatter();
  const { rows, filters } = await rowsFor(category, locale);
  const date = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'long' });

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.sample}>{t('sample', { patch: game.meta.patch, rank: tm('rank') })}</p>
      </header>

      <StatsTable
        category={category}
        rows={rows}
        filters={filters}
        defaultFilter={category === 'items' ? 'standard' : null}
        reliable={RELIABLE}
        nav={
          <nav className={styles.categories} aria-label={t('categoriesLabel')}>
            {CATEGORIES.map((c) => (
              <Link key={c} href={categoryHref(c)} className={styles.category} aria-current={c === category ? 'page' : undefined}>
                {t(`categories.${c}`)}
              </Link>
            ))}
          </nav>
        }
      >
        <DataNotes
          title={t('dataTitle')}
          notes={[
            t('dataSample', { games: format.number(stats.meta.games), from: date(stats.meta.from), to: date(stats.meta.to) }),
            tm('privateNote'),
            t('dataCount'),
            t('dataImpact'),
            t('dataBias'),
            t('dataAugments'),
            t('dataMissing'),
          ]}
        />
      </StatsTable>
    </div>
  );
}
