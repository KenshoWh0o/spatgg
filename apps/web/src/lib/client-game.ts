/**
 * Données du jeu pour le navigateur : la palette de recherche et les infobulles. Construites côté
 * serveur, une fois par langue, et servies en JSON statique par /api/game/[locale] (prérendu au build).
 * Seuls les champs affichés y figurent : les composants client ne chargent jamais data.json entier.
 */
import { createTranslator } from 'next-intl';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';
import type { IconName } from '@/components/icons/Icon';
import { championById, game, itemById, traitById, tr, type AppLocale } from './game';
import { normalizeSearch, type SearchEntry } from './search';
import { compName, compSlug, stats, unlockById } from './stats';

export type UnitTip = {
  name: string;
  cost: number;
  icon: string;
  traits: { name: string; icon: string }[];
  /** Condition de déblocage (champion à débloquer), sinon null. */
  unlock: string | null;
};

export type ItemTip = {
  name: string;
  icon: string;
  /** Effet de l'objet (texte du jeu), null si inconnu. */
  text: string | null;
  /** Identifiants des deux composants, si l'objet se fabrique. */
  recipe: [string, string] | null;
};

export type TraitTip = {
  name: string;
  icon: string;
  /** Trait d'un seul champion (palier unique, à 1 unité). */
  unique: boolean;
  /**
   * Paliers dans l'ordre : nombre d'unités (« 6–7 » quand le seuil exact n'a pas été observé) et style
   * Riot du palier (1 bronze, 2 argent, 3 unique, 4 or, 5 chromatique).
   */
  tiers: { count: string; style: number }[];
  note: string | null;
};

export type ClientGame = {
  search: SearchEntry[];
  units: Record<string, UnitTip>;
  items: Record<string, ItemTip>;
  traits: Record<string, TraitTip>;
};

const MESSAGES = { fr, en };
const TIERS = ['S', 'A', 'B', 'C', 'D'];

/** Les 7 pages proposées par la palette : icône d'interface, clés du libellé et de la précision. */
const PAGES: { href: string; icon: IconName; label: string; sub: string }[] = [
  { href: '/meta', icon: 'meta', label: 'nav.meta', sub: 'search.pages.meta' },
  { href: '/stats', icon: 'stats', label: 'nav.stats', sub: 'search.pages.stats' },
  { href: '/emblems', icon: 'emblems', label: 'nav.emblems', sub: 'search.pages.emblems' },
  { href: '/tools/planner', icon: 'planner', label: 'tools.planner.title', sub: 'home.tools.planner.text' },
  { href: '/tools/items', icon: 'items', label: 'tools.items.title', sub: 'home.tools.items.text' },
  { href: '/tools/reroll', icon: 'reroll', label: 'tools.reroll.title', sub: 'home.tools.reroll.text' },
  { href: '/tools/encounters', icon: 'encounters', label: 'tools.encounters.title', sub: 'home.tools.encounters.text' },
];

export function buildClientGame(locale: AppLocale): ClientGame {
  const messages = MESSAGES[locale];
  const t = createTranslator({ locale, messages, namespace: 'search' });
  // Clés de la table PAGES, écrites en entier : présentes dans les deux langues (test des messages).
  const text = createTranslator({ locale, messages }) as unknown as (key: string) => string;
  const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const keys = (...words: (string | null | undefined)[]) => normalizeSearch(words.filter(Boolean).join(' '));
  const byLabel = (a: SearchEntry, b: SearchEntry) => a.label.localeCompare(b.label, locale);
  const statsQuery = (path: string, label: string) => `${path}?q=${encodeURIComponent(label)}`;

  // Compos : de la meilleure à la moins bonne (tier, puis place moyenne) ; les compos sans tier à la fin.
  const tierRank = (tier: string | null) => (tier ? TIERS.indexOf(tier) : TIERS.length);
  const comps: SearchEntry[] = [...stats.comps]
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier) || a.avg - b.avg)
    .map((comp) => {
      const carry = comp.carry ? championById.get(comp.carry) : undefined;
      const trait = comp.trait ? traitById.get(comp.trait) : undefined;
      const avg = decimal.format(comp.avg);
      return {
        kind: 'comp',
        label: compName(comp, locale),
        sub: comp.tier ? t('compTier', { tier: comp.tier, avg }) : t('comp', { avg }),
        href: `/meta/${compSlug(comp)}`,
        icon: carry?.icon ?? null,
        keys: keys(
          trait ? tr(trait.name, locale) : null,
          ...comp.board.map((id) => {
            const champion = championById.get(id);
            return champion ? tr(champion.name, locale) : null;
          }),
        ),
      };
    });

  const withStats = { units: new Set(stats.units.map((u) => u.id)), items: new Set(stats.items.map((i) => i.id)) };

  const champions: SearchEntry[] = game.champions
    .filter((c) => withStats.units.has(c.id))
    .map((c) => {
      const label = tr(c.name, locale);
      return {
        kind: 'champion' as const,
        label,
        sub: t('champion', { cost: c.cost }),
        href: statsQuery('/stats/champions', label),
        icon: c.icon,
        keys: keys(...c.traits.map((id) => (traitById.get(id) ? tr(traitById.get(id)!.name, locale) : null))),
      };
    })
    .sort(byLabel);

  const traitStats = new Set(stats.traits.map((s) => s.id));
  const traits: SearchEntry[] = game.traits
    .filter((trait) => traitStats.has(trait.id) && trait.icon)
    .map((trait) => {
      const label = tr(trait.name, locale);
      const tiers = trait.tiers.map((x) => x.minUnits).join(', ');
      return {
        kind: 'trait' as const,
        label,
        sub: trait.unique ? t('uniqueTrait') : tiers ? t('trait', { tiers }) : t('kindLabels.trait'),
        href: statsQuery('/stats/traits', label),
        icon: trait.icon,
        keys: keys(...game.champions.filter((c) => c.traits.includes(trait.id)).map((c) => tr(c.name, locale))),
      };
    })
    .sort(byLabel);

  const items: SearchEntry[] = game.items
    .filter((item) => withStats.items.has(item.id) && item.icon)
    .map((item) => {
      const label = tr(item.name, locale);
      const trait = item.trait ? traitById.get(item.trait) : undefined;
      const parts = item.recipe?.map((id) => itemById.get(id)).filter((x) => x != null) ?? [];
      return {
        kind: 'item' as const,
        label,
        sub: t(`kinds.${item.kind}`),
        // Les emblèmes ont leur classement ; les autres objets sont tous dans celui des objets (/stats).
        href: statsQuery(item.kind === 'emblem' ? '/stats/emblems' : '/stats', label),
        icon: item.icon,
        keys: keys(trait ? tr(trait.name, locale) : null, ...parts.map((x) => tr(x.name, locale))),
      };
    })
    .sort(byLabel);

  const pages: SearchEntry[] = PAGES.map((page) => ({
    kind: 'page',
    label: text(page.label),
    sub: text(page.sub),
    href: page.href,
    icon: page.icon,
    keys: '',
  }));

  const units: Record<string, UnitTip> = {};
  for (const c of game.champions) {
    const unlock = unlockById.get(c.id)?.conditions[0];
    units[c.id] = {
      name: tr(c.name, locale),
      cost: c.cost,
      icon: c.icon,
      traits: c.traits
        .map((id) => traitById.get(id))
        .filter((x) => x != null)
        .map((x) => ({ name: tr(x.name, locale), icon: x.icon })),
      unlock: unlock ? tr(unlock.description, locale) : null,
    };
  }

  const itemTips: Record<string, ItemTip> = {};
  for (const item of game.items) {
    if (!item.icon) continue;
    itemTips[item.id] = {
      name: tr(item.name, locale),
      icon: item.icon,
      text: item.description ? tr(item.description, locale) : null,
      recipe: item.recipe,
    };
  }

  const traitTips: Record<string, TraitTip> = {};
  for (const trait of game.traits) {
    traitTips[trait.id] = {
      name: tr(trait.name, locale),
      icon: trait.icon,
      unique: trait.unique,
      tiers: trait.tiers.map((x) => ({
        count: x.exact ? String(x.minUnits) : `${x.range[0]}–${x.range[1]}`,
        style: x.style,
      })),
      note: trait.note ? tr(trait.note, locale) : null,
    };
  }

  return { search: [...comps, ...champions, ...traits, ...items, ...pages], units, items: itemTips, traits: traitTips };
}
