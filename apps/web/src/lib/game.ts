/**
 * Données du set, lues côté serveur depuis packages/game-data/data/current.json (généré par
 * `pnpm data:import`). Les composants client ne reçoivent que les champs dont ils ont besoin.
 */
import raw from '@spatgg/game-data/data.json';
import type { Augment, Champion, GameData, Item, Localized, Status, Trait } from '@spatgg/game-data';

const source = raw as unknown as GameData;

/**
 * Deux champions peuvent porter le même nom (au set 19 : Akali K/DA et Akali True Damage).
 * On ajoute alors entre parenthèses le nom du premier trait de l'un qui n'est pas unique et que
 * l'autre n'a pas : « Akali (K/DA) », « Akali (True Damage) ». Les autres noms ne changent pas.
 */
function disambiguate(data: GameData): Champion[] {
  const holders = new Map<string, number>();
  for (const c of data.champions) for (const id of c.traits) holders.set(id, (holders.get(id) ?? 0) + 1);
  const traitName = new Map(data.traits.map((t) => [t.id, t.name]));
  return data.champions.map((c) => {
    const namesakes = data.champions.filter((o) => o.id !== c.id && o.name.fr === c.name.fr);
    if (!namesakes.length) return c;
    const own = c.traits.find((id) => (holders.get(id) ?? 0) > 1 && !namesakes.some((o) => o.traits.includes(id)));
    const suffix = own ? traitName.get(own) : undefined;
    if (!suffix) return c;
    return { ...c, name: { fr: `${c.name.fr} (${suffix.fr})`, en: `${c.name.en} (${suffix.en || suffix.fr})` } };
  });
}

export const game: GameData = { ...source, champions: disambiguate(source) };

export type AppLocale = 'fr' | 'en';

export function tr(text: Localized, locale: string): string {
  return text[locale as AppLocale] || text.fr;
}

export const championById = new Map<string, Champion>(game.champions.map((c) => [c.id, c]));
export const traitById = new Map<string, Trait>(game.traits.map((t) => [t.id, t]));
export const itemById = new Map<string, Item>(game.items.map((i) => [i.id, i]));
export const augmentById = new Map<string, Augment>(game.augments.map((a) => [a.id, a]));

/** Les dix composants, dans l'ordre du jeu : attaque, défense, puis spatule et poêle. */
const COMPONENT_ORDER = ['BFSword', 'RecurveBow', 'NeedlesslyLargeRod', 'TearOfTheGoddess', 'ChainVest', 'NegatronCloak', 'GiantsBelt', 'SparringGloves', 'Spatula', 'FryingPan'];
export const components: Item[] = game.items
  .filter((i) => i.kind === 'component')
  .sort((a, b) => COMPONENT_ORDER.indexOf(a.id.replace('DA_Component_', '')) - COMPONENT_ORDER.indexOf(b.id.replace('DA_Component_', '')));

/** Le nom court que disent les joueurs, toujours contenu dans le nom complet. */
const SHORT: Record<string, Localized> = {
  BFSword: { fr: 'BF', en: 'Sword' },
  RecurveBow: { fr: 'Arc', en: 'Bow' },
  NeedlesslyLargeRod: { fr: 'Baguette', en: 'Rod' },
  TearOfTheGoddess: { fr: 'Larme', en: 'Tear' },
  ChainVest: { fr: 'Cotte', en: 'Vest' },
  NegatronCloak: { fr: 'Négatron', en: 'Cloak' },
  GiantsBelt: { fr: 'Ceinture', en: 'Belt' },
  SparringGloves: { fr: 'Gants', en: 'Gloves' },
  Spatula: { fr: 'Spatule', en: 'Spatula' },
  FryingPan: { fr: 'Poêle', en: 'Pan' },
};
export const shortName = (component: Item, locale: string): string => tr(SHORT[component.id.replace('DA_Component_', '')] ?? component.name, locale);

/** Les surnoms qui ne sont pas les initiales du nom anglais. */
const NICKNAMES: Record<string, string> = { DA_Bloodthirster: 'BT', DA_Quicksilver: 'QSS' };

function initials(item: Item): string | null {
  const words = item.name.en.replace(/['’]/g, '').split(/\s+/);
  return NICKNAMES[item.id] ?? (item.kind === 'standard' && words.length > 1 ? words.map((word) => word[0]).join('').toUpperCase() : null);
}

/**
 * Les autres noms d'une chose, pour la recherche : son nom anglais sur une page en français (celui des guides et des
 * diffusions), et les initiales d'un objet courant, comme les joueurs les disent (IE, HoJ, JG).
 */
export function otherNames(thing: { id: string; name: Localized }, locale: string): string[] {
  const english = locale !== 'en' && thing.name.en && thing.name.en !== tr(thing.name, locale) ? thing.name.en : null;
  const item = itemById.get(thing.id);
  return [english, item ? initials(item) : null].filter((name) => name !== null);
}

/** Date d'import, écrite dans la langue de la page. */
export function importDate(locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(game.meta.generatedAt),
  );
}

export type { Champion, Item, Localized, Status, Trait };
