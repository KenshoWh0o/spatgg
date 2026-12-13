/**
 * Statistiques calculées par spatgg (packages/stats/data/stats.json, écrit par `pnpm stats:compute`).
 * Lues côté serveur ; les composants client ne reçoivent que ce qu'ils affichent.
 */
import raw from '@spatgg/stats/stats.json';
import type { Comp, StatsFile } from '@spatgg/stats';
import { championById, game, itemById, traitById, tr } from './game';

export const stats = raw as unknown as StatsFile;

/**
 * Pages de stats publiques depuis le 12 décembre 2026 (décision du porteur du projet, cahier des charges,
 * « Décisions validées »). SPATGG_STATS=off les remplace par « Bientôt » sans toucher au code.
 */
export const statsVisible = process.env.SPATGG_STATS !== 'off';

/** En dessous de ce nombre de plateaux, un chiffre est grisé (peu fiable). */
export const RELIABLE = 50;

const short = (id: string) =>
  id
    .replace(/^DA_/, '')
    .replace(/19(_UniqueTrait)?$/, '')
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase();

/** Adresse lisible d'une compo : « jazz-smeech ». */
export function compSlug(comp: Pick<Comp, 'carry' | 'trait'>): string {
  return [comp.trait ? short(comp.trait) : null, comp.carry ? short(comp.carry) : 'sans-carry'].filter(Boolean).join('-');
}

export const compBySlug = new Map(stats.comps.map((c) => [compSlug(c), c]));
export const compById = new Map(stats.comps.map((c) => [c.id, c]));

export function compName(comp: Pick<Comp, 'carry' | 'trait'>, locale: string): string {
  const trait = comp.trait ? traitById.get(comp.trait) : null;
  const carry = comp.carry ? championById.get(comp.carry) : null;
  const traitLabel = trait ? tr(trait.name, locale) : null;
  // « K/DA Akali (K/DA) » se lit « K/DA Akali » : la précision entre parenthèses répète déjà le trait.
  const carryLabel = carry ? tr(carry.name, locale).replace(` (${traitLabel})`, '') : null;
  return [traitLabel, carryLabel].filter(Boolean).join(' ');
}

export const championName = (id: string, locale: string) => {
  const c = championById.get(id);
  return c ? tr(c.name, locale) : id;
};
export const itemName = (id: string, locale: string) => {
  const i = itemById.get(id);
  return i ? tr(i.name, locale) : id;
};
export const traitName = (id: string, locale: string) => {
  const t = traitById.get(id);
  return t ? tr(t.name, locale) : id;
};

/** Objets d'une unité dans une compo, prêts pour UnitIcon (3 au plus). */
export function unitItems(comp: Comp, unitId: string, locale: string, count = 3) {
  const unit = comp.units.find((u) => u.id === unitId);
  // Sans build complet assez fréquent : les objets portés dans au moins 20 % des parties où l'unité est jouée.
  const seen = unit ? unit.freq * comp.n : 0;
  const build =
    unit?.builds[0]?.items ??
    unit?.items
      .filter((i) => i.n >= seen * 0.2)
      .slice(0, count)
      .map((i) => i.id) ??
    [];
  return build
    .map((id) => itemById.get(id))
    .filter((i) => i != null)
    .map((i) => ({ src: i.icon, name: tr(i.name, locale) }));
}

/** Date de la dernière partie de l'échantillon, dans la langue de la page. */
export function statsDate(locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(new Date(stats.meta.to));
}

/** Condition de déblocage d'un champion (premier texte des conditions), par identifiant. */
export const unlockById = new Map(game.unlocks.map((u) => [u.champion, u]));

/** Fiabilité d'un échantillon : au moins 50 plateaux fiable, 15 à confirmer, sinon peu fiable. */
export function reliability(n: number): 'high' | 'medium' | 'low' {
  if (n >= RELIABLE) return 'high';
  if (n >= 15) return 'medium';
  return 'low';
}

/** Une compo prête pour CompCard : plateau type trié par coût, objets des porteurs, 3 étoiles si fréquent. */
export function compCardProps(comp: Comp, locale: string) {
  const carry = comp.carry ? championById.get(comp.carry) : undefined;
  const units = comp.board
    .map((id) => ({ champion: championById.get(id), unit: comp.units.find((u) => u.id === id) }))
    .filter((u) => u.champion != null)
    .sort((a, b) => a.champion!.cost - b.champion!.cost || a.champion!.id.localeCompare(b.champion!.id))
    .map(({ champion, unit }) => ({
      src: champion!.icon,
      name: tr(champion!.name, locale),
      cost: champion!.cost,
      stars: (unit && unit.threeStar >= 0.5 ? 3 : 1) as 1 | 3,
      items: unitItems(comp, champion!.id, locale),
      carry: champion!.id === comp.carry,
    }));
  // Traits actifs : pour chaque trait, le palier le plus fréquent, s'il est présent dans au moins 40 % des parties.
  const seen = new Set<string>();
  const traits = comp.traits
    .filter((x) => !seen.has(x.id) && (seen.add(x.id), true))
    .filter((x) => x.freq >= 0.4 && x.style > 0 && traitById.get(x.id)?.unique === false)
    .sort((a, b) => b.style - a.style || b.units - a.units)
    .slice(0, 5)
    .map((x) => {
      const trait = traitById.get(x.id)!;
      return { src: trait.icon, name: tr(trait.name, locale), units: x.units, style: x.style };
    })
    .filter((x) => x.src);
  return {
    href: `/meta/${compSlug(comp)}`,
    name: compName(comp, locale),
    traits,
    carryName: carry ? tr(carry.name, locale) : null,
    tier: comp.tier,
    average: comp.avg,
    top4: comp.top4,
    win: comp.win,
    play: comp.pick,
    games: comp.n,
    art: carry?.art ?? carry?.splash ?? game.champions[0].splash,
    splashSrc: carry?.splash ?? game.champions[0].splash,
    units,
  };
}

/** Valeurs du libellé de style (« Reroll niveau 6, puis niveau 9 ») ; règle : docs/tft/expertise-tft.md, 9.8. */
export const styleValues = (comp: Pick<Comp, 'level' | 'rerollLevel'>) => ({
  level: comp.level,
  reroll: comp.rerollLevel ?? comp.level,
});
