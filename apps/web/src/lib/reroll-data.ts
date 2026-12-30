/** Ce que l'outil Reroll envoie au navigateur : les champions, leur réserve, les chances en boutique, l'XP. */
import { artView } from './views';
import { stats } from './comps';
import { compLinks } from './element-sheets';
import { game, tr } from './game';
import { oddsAt, stockFor } from './pool';
import { fitAsk, startAsk, unitOf, writeAsk, type Ask, type Goal, type RollData } from './reroll-tool';
import { searchKeys } from './search';
import { slugify } from './slugs';

/** Part des plateaux où un champion finit en 3 étoiles, à partir de laquelle c'est l'objectif qu'on propose. */
const OFTEN = 1 / 3;
const POPULAR = 10;
const RIVALS = 7;
const COMPS = 4;

const unlockable = new Set(game.unlocks.map((u) => u.champion));
const byUnit = new Map(stats.units.map((u) => [u.id, u]));

/** Plateaux où il finit en 3 étoiles, et leur part. */
const maxed = (id: string) => {
  const stars = byUnit.get(id)?.byStar ?? [];
  const n = stars.find((s) => s.star === 3)?.n ?? 0;
  return { n, share: n / Math.max(1, stars.reduce((sum, s) => sum + s.n, 0)) };
};

const cache = new Map<string, RollData>();

export function rollData(locale: string): RollData {
  const known = cache.get(locale);
  if (known) return known;
  const units = [...game.champions]
    .sort((a, b) => a.cost - b.cost || tr(a.name, locale).localeCompare(tr(b.name, locale), locale))
    .map((champion) => {
      const { id, name, cost, icon } = champion;
      const { art, focus } = artView(id);
      return {
        id,
        slug: slugify(name.en),
        name: tr(name, locale),
        cost,
        icon,
        art,
        focus,
        keys: searchKeys([name.fr, name.en]),
        locked: unlockable.has(id),
        goal: (maxed(id).share >= OFTEN ? 3 : 2) as Goal,
        rivals: (byUnit.get(id)?.pick ?? 0) * RIVALS,
        ...stockFor(champion),
        comps: compLinks(byUnit.get(id)?.comps, locale)
          .slice(0, COMPS)
          .map((c) => ({ id: c.id, lead: c.names.lead, trait: c.names.trait, tier: c.tier, avg: c.avg })),
      };
    });
  const data: RollData = {
    units,
    popular: game.champions
      .map(({ id }) => ({ id, n: maxed(id).n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, POPULAR)
      .map((u) => u.id),
    odds: game.shop.levels.filter((l) => l.level <= 10).map((l) => oddsAt(l.level).map((share) => share / 100)),
    xp: Object.fromEntries(Object.entries(game.shop.xpToNext).map(([level, xp]) => [Number(level), xp])),
  };
  cache.set(locale, data);
  return data;
}

/** L'adresse de l'outil sur une question précise ; ce qu'on ne dit pas garde la valeur de départ. */
export function rollHref({ unit, ...more }: Pick<Ask, 'unit'> & Partial<Ask>): string {
  const data = rollData('fr');
  return `/tools/reroll?${writeAsk(fitAsk({ ...startAsk(unitOf(unit, data)!, data), ...more }, data), data)}`;
}
