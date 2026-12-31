/** Ce que la table des recettes emporte dans le navigateur, construit côté serveur, une fois par langue. */
import { itemSheet } from './element-sheets';
import { components, game, otherNames, shortName, traitById, type Item } from './game';
import { EMPTY, writeHave } from './have';
import { haveLink } from './have-data';
import { FAMILIES, type Family, type RecipeData, type RecipeItem, type RecipeThing } from './recipes';
import { searchKeys } from './search';
import { itemHref } from './slugs';

const HOLDERS = 5;
const COMPS = 4;
/** Plateaux par joueur et par partie : la part d'un objet se lit sur l'ensemble des plateaux. */
const BOARDS = 8;

const english = (item: Item) => (item.text?.en ?? []).map((part) => (typeof part === 'string' ? part : part[0])).join('');
/**
 * Familles lues dans les mots-clés anglais du jeu, les mêmes d'un objet à l'autre : Burn et Wound (brûlure et
 * hémorragie), Sunder (scission), Shred (scission magique), Precision, Unstoppable et untargetable.
 */
const TESTS: Record<Family, (item: Item) => boolean> = {
  antiheal: (item) => /\b(Burn|Wound)\b/.test(english(item)),
  sunder: (item) => /\bSunders?\b/.test(english(item)),
  shred: (item) => /\bShreds?\b/.test(english(item)),
  precision: (item) => /\bPrecision\b/.test(english(item)),
  mana: (item) => /(Gain|grant)[^.]*\bMana\b/.test(english(item)),
  vamp: (item) => item.stats.some((s) => s.key === 'omnivamp'),
  steady: (item) => /\b(Unstoppable|untargetable)\b/.test(english(item)),
  team: (item) => /maximum team size/.test(english(item)),
  emblem: (item) => item.kind === 'emblem',
};

const cache = new Map<string, RecipeData>();
export function recipeData(locale: string): RecipeData {
  const known = cache.get(locale);
  if (known) return known;

  const both = (item: Item) => [item.name.fr, item.name.en];
  const units: RecipeData['units'] = {};
  const comps: RecipeData['comps'] = {};
  const nameOf = new Map(components.map((c) => [c.id, [...both(c), shortName(c, locale)]]));
  const thing = (item: Item) => {
    const sheet = itemSheet(item, locale);
    const { id, name, icon } = sheet.item;
    const base: RecipeThing = {
      id,
      name,
      icon,
      href: itemHref(id),
      kind: item.kind,
      keys: '',
      stats: sheet.stats,
      text: sheet.text,
      comps: [...sheet.comps]
        .sort((a, b) => (b.perBoard ?? b.freq) - (a.perBoard ?? a.freq))
        .slice(0, COMPS)
        .map(({ id: comp, names, tier, unit, freq, perBoard }) => {
          comps[comp] ??= { lead: names.lead, trait: names.trait, tier, unit };
          return { id: comp, freq, ...(perBoard !== undefined && { perBoard }) };
        }),
      have: item.recipe ? `/meta?${writeHave({ ...EMPTY, components: item.recipe })}` : (haveLink(id, locale)?.href ?? null),
    };
    return { base, sheet };
  };

  const items = game.items
    .filter((item) => item.recipe || item.kind === 'emblem')
    .map((item): RecipeItem => {
      const { base, sheet } = thing(item);
      const traitNames = item.trait && traitById.has(item.trait) ? Object.values(traitById.get(item.trait)!.name) : [];
      return {
        ...base,
        // Ses deux noms y sont déjà : il ne manque que ses initiales.
        keys: searchKeys([...both(item), ...otherNames(item, 'en'), ...traitNames, ...(item.recipe ?? []).flatMap((id) => nameOf.get(id)!)]),
        recipe: item.recipe as [string, string] | null,
        trait: sheet.trait,
        delta: sheet.row?.delta ?? null,
        sure: sheet.row?.sure ?? false,
        n: sheet.row?.n ?? 0,
        pick: (sheet.row?.perGame ?? 0) / BOARDS,
        holders: sheet.holders.slice(0, HOLDERS).map(({ unit, delta, sure }) => {
          units[unit.id] ??= unit;
          return { id: unit.id, delta, sure };
        }),
        // Un emblème se pose pour son trait : le reste de son texte décrit le trait, pas l'objet.
        families: item.kind === 'emblem' ? ['emblem'] : FAMILIES.filter((family) => TESTS[family](item)),
      };
    })
    .sort((a, b) => Number(!a.recipe) - Number(!b.recipe) || a.name.localeCompare(b.name, locale));

  const data: RecipeData = {
    components: components.map((c) => ({ ...thing(c).base, short: shortName(c, locale), keys: searchKeys(nameOf.get(c.id)!) })),
    items,
    first: items.filter((i) => i.recipe).reduce((best, i) => (i.pick > best.pick ? i : best)).id,
    units,
    comps,
  };
  cache.set(locale, data);
  return data;
}
