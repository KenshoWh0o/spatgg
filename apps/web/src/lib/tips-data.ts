/**
 * Ce que disent les infobulles, une fois par langue. Prérendu au build et servi comme un fichier par
 * /api/tips/[locale] : le navigateur ne le charge qu'à la première infobulle demandée.
 */
import type { Rich } from '@spatgg/game-data';
import { stats } from './comps';
import { game, tr, type AppLocale } from './game';
import { itemStatText, roleName, unlockText } from './game-text';
import { itemHref, traitHref, unitHref } from './slugs';

/** `href` : la page de l'élément. */
export type UnitTip = {
  name: string;
  href: string;
  cost: number;
  icon: string;
  role: string | null;
  traits: string[];
  ability: { name: string; icon: string; mana: string; text: Rich } | null;
  /** Condition pour voir ce champion en boutique (champion à débloquer), sinon null. */
  unlock: string | null;
  /** Les trois objets les plus portés. */
  items: string[];
};
export type ItemTip = {
  name: string;
  href: string;
  icon: string;
  kind: string;
  stats: string[];
  text: Rich | null;
  recipe: [string, string] | null;
};
export type TraitTip = {
  name: string;
  href: string;
  icon: string;
  text: Rich | null;
  rows: { count: string; style: number; text: Rich | null }[];
  units: string[];
};
export type Tips = { units: Record<string, UnitTip>; items: Record<string, ItemTip>; traits: Record<string, TraitTip> };

export function buildTips(locale: AppLocale): Tips {
  const unitStats = new Map(stats.units.map((u) => [u.id, u]));
  const unlocks = new Map(game.unlocks.map((u) => [u.champion, u]));

  const units: Tips['units'] = {};
  for (const c of game.champions) {
    const unlock = unlocks.get(c.id);
    units[c.id] = {
      name: tr(c.name, locale),
      href: unitHref(c.id),
      cost: c.cost,
      icon: c.icon,
      role: roleName(c.role, locale),
      traits: c.traits,
      ability: c.ability
        ? { name: tr(c.ability.name, locale), icon: c.ability.icon, mana: c.mana.join('/'), text: c.ability.text[locale] }
        : null,
      unlock: unlock ? unlockText(unlock, locale) : null,
      items: (unitStats.get(c.id)?.items ?? []).slice(0, 3).map((i) => i.id),
    };
  }

  const items: Tips['items'] = {};
  for (const item of game.items) {
    items[item.id] = {
      name: tr(item.name, locale),
      href: itemHref(item.id),
      icon: item.icon,
      kind: item.kind,
      stats: item.stats.map((s) => itemStatText(s, locale)),
      text: item.text?.[locale] ?? null,
      recipe: item.recipe,
    };
  }

  const traits: Tips['traits'] = {};
  for (const trait of game.traits) {
    traits[trait.id] = {
      name: tr(trait.name, locale),
      href: traitHref(trait.id),
      icon: trait.icon,
      text: trait.text?.[locale] ?? null,
      rows: trait.tiers.map((tier) => ({
        count: tier.exact ? String(tier.minUnits) : `${tier.range[0]}–${tier.range[1]}`,
        style: tier.style,
        text: trait.rows.find((r) => r.min === tier.minUnits)?.text[locale] ?? null,
      })),
      units: game.champions
        .filter((c) => c.traits.includes(trait.id))
        .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id))
        .map((c) => c.id),
    };
  }
  return { units, items, traits };
}
