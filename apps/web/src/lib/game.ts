/**
 * Données du set, lues côté serveur depuis packages/game-data/data/current.json (généré par
 * `pnpm data:import`). Les composants client ne reçoivent que les champs dont ils ont besoin.
 */
import raw from '@spatgg/game-data/data.json';
import type { Champion, GameData, Item, Localized, Status, Trait } from '@spatgg/game-data';

export const game = raw as unknown as GameData;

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
