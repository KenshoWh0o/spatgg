/**
 * Table des recettes : deux composants, un objet. Fonctions pures, appelées dans le navigateur ; les données viennent
 * de lib/recipes-data.ts.
 */
import type { Item, Rich } from '@spatgg/game-data';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import type { TraitView } from '@/components/stage/TraitMark';
import { hasWords, wordsOf } from './search';
import type { CompBrief } from './tools';

/** Ce qu'une équipe cherche dans un objet, au-delà des statistiques. Tiré des mots-clés du jeu (recipes-data.ts). */
export const FAMILIES = ['antiheal', 'sunder', 'shred', 'precision', 'mana', 'vamp', 'steady', 'team', 'emblem'] as const;
export type Family = (typeof FAMILIES)[number];

export type RecipeThing = ItemView & {
  href: string;
  kind: Item['kind'];
  /** Composants : le nom que disent les joueurs. */
  short?: string;
  /** Mots qui le trouvent, déjà normalisés. */
  keys: string;
  stats: string[];
  text: Rich | null;
  /** Compos où on le voit le plus, avec la part de leurs plateaux ; pour un composant, le nombre par plateau. */
  comps: { id: string; freq: number; perBoard?: number }[];
  /** « J'ai quoi ? » ouvert avec ce qu'il faut pour le fabriquer. */
  have: string | null;
};
export type RecipeItem = RecipeThing & {
  recipe: [string, string] | null;
  trait: (TraitView & { href: string }) | null;
  /** Écart de place du porteur, à nombre d'objets égal ; null si on l'a trop peu vu. */
  delta: number | null;
  sure: boolean;
  /** Plateaux où on l'a vu, et leur part. */
  n: number;
  pick: number;
  holders: { id: string; delta: number; sure: boolean }[];
  families: Family[];
};
export type RecipeData = {
  /** Dans l'ordre des lignes et des colonnes. */
  components: RecipeThing[];
  /** Tout ce qui se fabrique, puis les emblèmes sans recette. */
  items: RecipeItem[];
  /** L'objet montré à l'ouverture : le plus joué du patch. */
  first: string;
  /** Les champions et les compos cités par les objets, une fois chacun. */
  units: Record<string, UnitView & { href: string }>;
  comps: Record<string, CompBrief>;
};
export type RecipeIndex = {
  things: ReadonlyMap<string, RecipeThing | RecipeItem>;
  /** Paire de composants → objet. */
  made: ReadonlyMap<string, RecipeItem>;
};

export const pairKey = (a: string, b: string): string => (a < b ? `${a}+${b}` : `${b}+${a}`);
export const isRecipeItem = (thing: RecipeThing | RecipeItem): thing is RecipeItem => 'families' in thing;

export const recipeIndex = (data: RecipeData): RecipeIndex => ({
  things: new Map<string, RecipeThing | RecipeItem>([...data.components, ...data.items].map((x) => [x.id, x])),
  made: new Map(data.items.flatMap((item) => (item.recipe ? [[pairKey(...item.recipe), item] as const] : []))),
});

/** Ce qu'un composant permet de fabriquer, avec l'autre composant qu'il faut ; le meilleur effet d'abord. */
export function madeWith(component: string, data: RecipeData): { item: RecipeItem; partner: string }[] {
  return data.items
    .flatMap((item) => {
      if (!item.recipe?.includes(component)) return [];
      const [a, b] = item.recipe;
      return [{ item, partner: a === component ? b : a }];
    })
    .sort((x, y) => (x.item.delta ?? Infinity) - (y.item.delta ?? Infinity));
}

/**
 * Ce que la recherche et la famille allument dans la table ; null : on ne cherche rien. Chaque mot doit s'y trouver :
 * « bf larme » donne la Lance de Shojin, « larme larme » le Buff bleu.
 */
export function findRecipes(query: string, family: Family | null, data: RecipeData): ReadonlySet<string> | null {
  const words = wordsOf(query);
  if (!words.length && !family) return null;
  const twice = new Set(words).size < words.length;
  const has = ({ keys }: RecipeThing) => hasWords(keys, words);
  const found = data.items.filter(
    (i) => (!family || i.families.includes(family)) && has(i) && (!twice || i.recipe?.[0] === i.recipe?.[1]),
  );
  const named = words.length && !twice ? data.components.filter(has) : [];
  return new Set([...named, ...found].map((x) => x.id));
}

/* ---------- Adresse ---------- */

const shorten = (id: string) => id.replace(/^DA_(Component_)?/, '');
export const writePick = (id: string): string => `i=${shorten(id)}`;
export function readPick(params: Pick<URLSearchParams, 'get'>, index: RecipeIndex): string | null {
  const text = params.get('i');
  return [...index.things.keys()].find((id) => shorten(id) === text) ?? null;
}
