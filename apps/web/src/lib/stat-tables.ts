/**
 * Lignes des tableaux de statistiques, construites côté serveur et réduites à ce que le tableau montre.
 * Chaque chiffre vient de packages/stats ; ici on ne fait que comparer et regrouper.
 */
import type { Previous, TraitStats } from '@spatgg/stats';
import { stats } from './comps';
import { championById, game, itemById, otherNames, traitById, tr } from './game';
import { searchKeys } from './search';
import { itemHref, traitHref, unitHref } from './slugs';
import type { ItemRow, Part, Result, TraitRow, TraitStep, UnitRow } from './stat-rows';
import { isSure, trendOf } from './trend';
import { itemView, unitView } from './views';

/** Les lignes d'une langue ne se calculent qu'une fois : chaque fiche d'élément reprend la sienne. */
function perLocale<Row>(build: (locale: string) => Row[]): (locale: string) => Row[] {
  const made = new Map<string, Row[]>();
  return (locale) => {
    const known = made.get(locale) ?? build(locale);
    made.set(locale, known);
    return known;
  };
}

const round = (value: number, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;

function movedOf(own: { n: number; avg: number; previous: Previous | null }): Result['moved'] {
  const way = trendOf(own)?.way ?? 'steady';
  return way === 'steady' ? null : { way, before: own.previous!.avg };
}

/* ---------- Champions ---------- */

/** Place moyenne de tous les champions d'un coût, pondérée par leurs plateaux. */
const costAverage = new Map<number, number>();
for (const cost of new Set(stats.units.map((u) => u.cost))) {
  const same = stats.units.filter((u) => u.cost === cost);
  const n = same.reduce((sum, u) => sum + u.n, 0);
  costAverage.set(cost, same.reduce((sum, u) => sum + u.avg * u.n, 0) / n);
}

export const unitRows = perLocale((locale): UnitRow[] => {
  return stats.units.flatMap((u) => {
    const champion = championById.get(u.id);
    if (!champion) return [];
    const traits = champion.traits.map((id) => traitById.get(id)).filter((t) => t !== undefined);
    const names = traits.map((t) => tr(t.name, locale));
    const vsCost = u.avg - costAverage.get(u.cost)!;
    const part = (mean: { n: number; avg: number } | null | undefined): Part | null =>
      mean && mean.n ? { n: mean.n, avg: mean.avg, share: mean.n / u.n } : null;
    return {
      ...unitView(u.id, locale),
      href: unitHref(u.id),
      traits: names.join(', '),
      keys: searchKeys([tr(champion.name, locale), ...names, ...traits.flatMap((t) => otherNames(t, locale))]),
      n: u.n,
      avg: u.avg,
      top4: u.top4,
      win: u.win,
      pick: u.pick,
      places: u.places,
      moved: movedOf(u),
      vsCost: round(vsCost),
      sure: isSure(vsCost, u.n),
      stars: [1, 2, 3].map((star) => part(u.byStar.find((s) => s.star === star))) as UnitRow['stars'],
      full: part(u.full),
    };
  });
});

/* ---------- Objets ---------- */

/** Plateaux qu'il faut à un porteur pour qu'on le cite. */
const ENOUGH = 100;

export const itemRows = perLocale((locale): ItemRow[] => {
  return stats.items.flatMap((i) => {
    const item = itemById.get(i.id);
    if (!item) return [];
    const parts = (item.recipe ?? []).map((id) => itemById.get(id)!);
    const recipe = parts.map((part) => itemView(part.id, locale));
    return {
      ...itemView(i.id, locale),
      href: itemHref(i.id),
      kind: item.kind,
      recipe,
      keys: searchKeys([tr(item.name, locale), ...recipe.map((c) => c.name), ...[item, ...parts].flatMap((x) => otherNames(x, locale))]),
      n: i.n,
      avg: i.avg,
      top4: i.top4,
      win: i.win,
      perGame: i.pick * 8,
      places: i.places,
      moved: movedOf(i),
      delta: i.delta,
      sure: i.delta !== null && isSure(i.delta, i.n),
      holders: i.holders
        .filter((h) => h.n >= ENOUGH)
        .sort((a, b) => a.delta - b.delta)
        .slice(0, 3)
        .map((h) => ({ unit: unitView(h.id, locale), n: h.n, delta: h.delta })),
    };
  });
});

/* ---------- Traits ---------- */

/**
 * Résultat de chaque palier d'un trait. Cinq Gardes du corps ne donnent rien de plus que quatre : les plateaux qui
 * n'ont pas atteint le palier suivant comptent avec celui qu'ils ont.
 */
export function traitSteps(id: string): TraitStep[] {
  const tiers = traitById.get(id)?.tiers ?? [];
  const seen: TraitStats['tiers'] = stats.traits.find((t) => t.id === id)?.tiers ?? [];
  const active = seen.reduce((sum, t) => sum + t.n, 0);
  return tiers.map(({ minUnits, style }, i) => {
    const next = tiers[i + 1]?.minUnits ?? Infinity;
    const boards = seen.filter((t) => t.units >= minUnits && t.units < next);
    const n = boards.reduce((sum, t) => sum + t.n, 0);
    const mean = (value: (t: TraitStats['tiers'][number]) => number) => boards.reduce((sum, t) => sum + value(t) * t.n, 0) / n;
    return {
      min: minUnits,
      style,
      n,
      avg: n ? mean((t) => t.avg) : null,
      top4: n ? mean((t) => t.top4) : 0,
      win: n ? mean((t) => t.win) : 0,
      places: Array.from({ length: 8 }, (_, place) => boards.reduce((sum, t) => sum + t.places[place], 0)),
      share: active ? n / active : 0,
    };
  });
}

export const traitRows = perLocale((locale): TraitRow[] => {
  const champions = [...game.champions].sort((a, b) => a.cost - b.cost);
  return stats.traits.flatMap((s) => {
    const trait = traitById.get(s.id);
    if (!trait) return [];
    const name = tr(trait.name, locale);
    const units = champions.filter((c) => c.traits.includes(s.id)).map((c) => unitView(c.id, locale));
    const emblem = game.items.find((i) => i.kind === 'emblem' && i.trait === s.id);
    return {
      id: s.id,
      name,
      icon: trait.icon,
      href: traitHref(s.id),
      unique: trait.unique,
      keys: searchKeys([name, ...otherNames(trait, locale), ...units.map((u) => u.name)]),
      pick: s.tiers.reduce((sum, t) => sum + t.pick, 0),
      steps: traitSteps(s.id),
      units,
      emblem: emblem ? itemView(emblem.id, locale) : null,
    };
  });
});

