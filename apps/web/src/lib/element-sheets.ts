/** Ce que montrent les fiches d'un champion, d'un objet et d'un trait. Tout vient des stats et des fichiers du jeu. */
import type { InComp, Tier } from '@spatgg/stats';
import type { LocalizedRich, Rich } from '@spatgg/game-data';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { ArtView } from '@/components/stage/StageArt';
import type { TraitView } from '@/components/stage/TraitMark';
import { augmentRows, type AugmentRow } from './augments';
import { changeView, type ChangeView } from './changes';
import { compById, compNames, comps, stats, type CompNames } from './comps';
import { championById, game, itemById, traitById, type Champion, type Item, type Trait } from './game';
import { itemStatText, unlockText } from './game-text';
import { itemHref, traitHref, unitHref } from './slugs';
import type { ItemRow, TraitStep, UnitRow } from './stat-rows';
import { itemRows, traitSteps, unitRows } from './stat-tables';
import { isSure } from './trend';
import { artView, itemView, traitView, unitView } from './views';

export type Linked<T> = T & { href: string };
export type CompLink = {
  id: string;
  href: string;
  names: CompNames;
  tier: Tier;
  unit: UnitView;
  n: number;
  avg: number;
  /** Part des plateaux de la compo où l'élément est. */
  freq: number;
  /** Pour un composant : combien la compo en utilise par plateau. */
  perBoard?: number;
};

const read = (text: LocalizedRich | null | undefined, locale: string): Rich | null => {
  const rich = text?.[locale === 'en' ? 'en' : 'fr'];
  return rich?.length ? rich : null;
};
const linkItem = (id: string, locale: string): Linked<ItemView> => ({ ...itemView(id, locale), href: itemHref(id) });
const linkUnit = (id: string, locale: string): Linked<UnitView> => ({ ...unitView(id, locale), href: unitHref(id) });
const linkTrait = (id: string, locale: string): Linked<TraitView> => ({ ...traitView(id, locale), href: traitHref(id) });

/** Compos où on voit l'élément, de la plus à la moins fournie ; la place est celle des plateaux où il est. */
export function compLinks(list: InComp[] | undefined, locale: string): CompLink[] {
  return (list ?? []).slice(0, 8).flatMap((c) => {
    const comp = compById.get(c.id);
    if (!comp) return [];
    const link = { id: c.id, href: `/meta/${c.id}`, names: compNames(comp, locale), tier: comp.tier };
    return { ...link, unit: unitView(comp.carry, locale), n: c.n, avg: c.avg, freq: c.freq };
  });
}

/** Compos qui demandent le plus un composant. */
function compsWanting(component: string, locale: string): CompLink[] {
  return comps
    .map((comp) => ({ comp, perBoard: comp.components.find((c) => c.id === component)?.perBoard ?? 0 }))
    .sort((a, b) => b.perBoard - a.perBoard)
    .slice(0, 8)
    .map(({ comp, perBoard }) => ({
      id: comp.id,
      href: `/meta/${comp.id}`,
      names: compNames(comp, locale),
      tier: comp.tier,
      unit: unitView(comp.carry, locale),
      n: comp.n,
      avg: comp.avg,
      freq: 1,
      perBoard,
    }));
}

/* ---------- Champion ---------- */

/** PV à une, deux et trois étoiles (fichiers du jeu 19.2). */
const HEALTH = [1, 1.8, 3.24];
/** Part des plateaux où un champion porte l'objet, en dessous de laquelle on ne le montre pas. */
const HELD = 0.04;

export type UnitSheet = {
  unit: UnitView;
  art: ArtView;
  traits: Linked<TraitView>[];
  row: UnitRow | null;
  builds: { items: Linked<ItemView>[]; n: number; avg: number; rate: number }[];
  items: { item: Linked<ItemView>; n: number; avg: number; rate: number; delta: number; sure: boolean }[];
  comps: CompLink[];
  ability: { name: string; icon: string; text: Rich } | null;
  health: number[] | null;
  /** Chance par case de boutique ; null pour un champion qui n'y est pas dès le début. */
  shop: { levels: { level: number; share: number }[]; copies: number } | null;
  unlock: { level: number; text: string } | null;
  change: ChangeView | null;
};

const unitStats = new Map(stats.units.map((u) => [u.id, u]));
const unlocks = new Map(game.unlocks.map((u) => [u.champion, u]));

export function unitSheet(champion: Champion, locale: string): UnitSheet {
  const { id, cost } = champion;
  const own = unitStats.get(id);
  const unlock = unlocks.get(id);
  const lang = locale === 'en' ? 'en' : 'fr';
  return {
    unit: unitView(id, locale),
    art: artView(id),
    traits: champion.traits.map((trait) => linkTrait(trait, locale)),
    row: unitRows(locale).find((r) => r.id === id) ?? null,
    builds: (own?.builds ?? []).slice(0, 4).map((b) => ({ ...b, items: b.items.map((item) => linkItem(item, locale)) })),
    items: (own?.items ?? [])
      .filter((i) => i.rate >= HELD)
      .sort((a, b) => a.delta - b.delta)
      .slice(0, 12)
      .map((i) => ({ item: linkItem(i.id, locale), n: i.n, avg: i.avg, rate: i.rate, delta: i.delta, sure: isSure(i.delta, i.n) })),
    comps: compLinks(own?.comps, locale),
    ability: champion.ability
      ? { name: champion.ability.name[lang], icon: champion.ability.icon, text: champion.ability.text[lang] }
      : null,
    health: champion.stats.hp === null ? null : HEALTH.map((scale) => Math.round(champion.stats.hp! * scale)),
    shop:
      cost <= 5 && !unlock
        ? {
            levels: game.shop.levels.filter((l) => l.level >= 3).map((l) => ({ level: l.level, share: l.odds[cost - 1] / 100 })),
            copies: game.shop.copiesPerChampion[cost],
          }
        : null,
    unlock: unlock ? { level: unlock.requiredPlayerLevel, text: unlockText(unlock, locale) } : null,
    change: changeView(id, locale),
  };
}

/* ---------- Objet ---------- */

/** Un objet qu'on fabrique avec un composant : l'autre composant qu'il faut, et ce qu'il vaut. */
export type Made = Linked<ItemView> & { delta: number | null; sure: boolean; partner: ItemView | null; row: ItemRow | null };

export type ItemSheet = {
  item: ItemView;
  kind: Item['kind'];
  recipe: Linked<ItemView>[];
  text: Rich | null;
  stats: string[];
  trait: Linked<TraitView> | null;
  row: ItemRow | null;
  holders: { unit: Linked<UnitView>; n: number; avg: number; delta: number; sure: boolean }[];
  /** Le porteur mis en scène : celui à qui l'objet réussit le mieux, avec assez de plateaux pour le dire. */
  star: ArtView | null;
  comps: CompLink[];
  /** Ce qu'on peut faire d'autre avec chacun de ses composants, du meilleur effet au moins bon. */
  others: { component: Linked<ItemView>; items: Made[] }[];
  /** La version radieuse d'un objet standard, ou l'inverse. */
  twin: (Linked<ItemView> & { delta: number | null; sure: boolean }) | null;
  change: ChangeView | null;
};

/** Plateaux qu'il faut au porteur mis en scène. */
const STAR = 100;
const itemStats = new Map(stats.items.map((i) => [i.id, i]));
const plainId = (item: Item) => item.id.replace(/_?Radiant$/, '');

function withEffect(id: string, locale: string) {
  const own = itemStats.get(id);
  const delta = own?.delta ?? null;
  return { ...linkItem(id, locale), delta, sure: delta !== null && isSure(delta, own!.n) };
}

export function itemSheet(item: Item, locale: string): ItemSheet {
  const own = itemStats.get(item.id);
  const holders = [...(own?.holders ?? [])]
    .sort((a, b) => a.delta - b.delta)
    .map((h) => ({ unit: linkUnit(h.id, locale), n: h.n, avg: h.avg, delta: h.delta, sure: isSure(h.delta, h.n) }));
  const star = holders.find((h) => h.n >= STAR) ?? [...holders].sort((a, b) => b.n - a.n)[0];
  const components = item.kind === 'component' ? [item.id] : [...new Set(item.recipe ?? [])];
  const twin =
    item.kind === 'radiant' || item.kind === 'standard'
      ? game.items.find((other) => other.id !== item.id && other.kind === (item.kind === 'radiant' ? 'standard' : 'radiant') && plainId(other) === plainId(item))
      : undefined;
  const last = (delta: number | null) => delta ?? Infinity;
  const rows = new Map(itemRows(locale).map((r) => [r.id, r]));
  const make = (other: Item, component: string): Made => {
    const [a, b] = other.recipe!;
    return { ...withEffect(other.id, locale), partner: itemView(a === component ? b : a, locale), row: rows.get(other.id) ?? null };
  };
  return {
    item: itemView(item.id, locale),
    kind: item.kind,
    recipe: (item.recipe ?? []).map((id) => linkItem(id, locale)),
    text: read(item.text, locale),
    stats: item.stats.map((s) => itemStatText(s, locale)),
    trait: item.trait && traitById.has(item.trait) ? linkTrait(item.trait, locale) : null,
    row: rows.get(item.id) ?? null,
    holders,
    star: star && championById.has(star.unit.id) ? artView(star.unit.id) : null,
    comps: item.kind === 'component' ? compsWanting(item.id, locale) : compLinks(own?.comps, locale),
    others: components.map((component) => ({
      component: linkItem(component, locale),
      items: game.items
        .filter((other) => other.id !== item.id && other.recipe?.includes(component))
        .map((other) => make(other, component))
        .sort((a, b) => last(a.delta) - last(b.delta)),
    })),
    twin: twin ? withEffect(twin.id, locale) : null,
    change: changeView(item.id, locale),
  };
}

/* ---------- Trait ---------- */

export type TraitSheet = {
  trait: TraitView;
  unique: boolean;
  text: Rich | null;
  note: string | null;
  /** Part des plateaux où il est actif. */
  pick: number;
  steps: (TraitStep & { text: Rich | null })[];
  units: { unit: Linked<UnitView>; row: UnitRow | null }[];
  emblem: { item: Linked<ItemView>; recipe: Linked<ItemView>[]; delta: number | null; sure: boolean; holders: ItemSheet['holders'] } | null;
  comps: CompLink[];
  augments: AugmentRow[];
  arts: ArtView[];
  change: ChangeView | null;
};

const traitStats = new Map(stats.traits.map((t) => [t.id, t]));

export function traitSheet(trait: Trait, locale: string): TraitSheet {
  const own = traitStats.get(trait.id);
  const rows = new Map(unitRows(locale).map((r) => [r.id, r]));
  const members = game.champions.filter((c) => c.traits.includes(trait.id)).sort((a, b) => a.cost - b.cost);
  const emblem = game.items.find((i) => i.kind === 'emblem' && i.trait === trait.id);
  const sheet = emblem ? itemSheet(itemById.get(emblem.id)!, locale) : null;
  // Sur scène, ceux qu'on voit le plus souvent.
  const known = [...members].sort((a, b) => (rows.get(b.id)?.n ?? 0) - (rows.get(a.id)?.n ?? 0));
  return {
    trait: traitView(trait.id, locale),
    unique: trait.unique,
    text: read(trait.text, locale),
    note: trait.note?.[locale === 'en' ? 'en' : 'fr'] ?? null,
    pick: (own?.tiers ?? []).reduce((sum, t) => sum + t.pick, 0),
    steps: traitSteps(trait.id).map((step) => ({ ...step, text: read(trait.rows.find((r) => r.min === step.min)?.text, locale) })),
    units: members.map((c) => ({ unit: linkUnit(c.id, locale), row: rows.get(c.id) ?? null })),
    emblem: sheet
      ? { item: linkItem(emblem!.id, locale), recipe: sheet.recipe, delta: sheet.row?.delta ?? null, sure: sheet.row?.sure ?? false, holders: sheet.holders }
      : null,
    comps: compLinks(own?.comps, locale),
    augments: augmentRows(locale).filter((a) => a.traits.some((t) => t.id === trait.id)),
    arts: known.slice(0, 3).map((c) => artView(c.id)),
    change: changeView(trait.id, locale),
  };
}
