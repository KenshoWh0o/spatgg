/**
 * Adresses des fiches : /stats/champions/jax, /stats/items/spear-of-shojin, /stats/traits/jazz.
 * Tirées des noms anglais (les chemins sont en anglais dans les deux langues), uniques, stables tant que Riot ne
 * renomme pas l'élément.
 */
import { game, type Champion, type Item, type Trait } from './game';

export const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    // « K'Santé » donne ksante, comme les adresses des compos.
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function table<T extends { id: string; name: { en: string } }>(elements: T[], path: string) {
  const bySlug = new Map<string, T>();
  const hrefs = new Map<string, string>();
  for (const element of elements) {
    const base = slugify(element.name.en) || slugify(element.id);
    let slug = base;
    for (let k = 2; bySlug.has(slug); k++) slug = `${base}-${k}`;
    bySlug.set(slug, element);
    hrefs.set(element.id, `${path}/${slug}`);
  }
  return { bySlug, hrefs };
}

const units = table<Champion>(game.champions, '/stats/champions');
const items = table<Item>(game.items, '/stats/items');
const traits = table<Trait>(game.traits, '/stats/traits');

export const unitBySlug = units.bySlug;
export const itemBySlug = items.bySlug;
export const traitBySlug = traits.bySlug;

export const unitHref = (id: string) => units.hrefs.get(id) ?? '/stats';
export const itemHref = (id: string) => items.hrefs.get(id) ?? '/stats/items';
export const traitHref = (id: string) => traits.hrefs.get(id) ?? '/stats/traits';

/** Adresse d'un élément désigné par « unit:… », « item:… » ou « trait:… » ; null s'il n'existe pas. */
export function hrefOf(ref: string): string | null {
  const [kind, id] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
  const found = { unit: units, item: items, trait: traits }[kind];
  return found?.hrefs.get(id) ?? null;
}
