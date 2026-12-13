/**
 * Données du set, lues côté serveur depuis packages/game-data/data/current.json (généré par
 * `pnpm data:import`). Les composants client ne reçoivent que les champs dont ils ont besoin.
 */
import raw from '@spatgg/game-data/data.json';
import type { Champion, GameData, Item, Localized, Status, Trait } from '@spatgg/game-data';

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

/** Date d'import, écrite dans la langue de la page. */
export function importDate(locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(game.meta.generatedAt),
  );
}

export type { Champion, Item, Localized, Status, Trait };
