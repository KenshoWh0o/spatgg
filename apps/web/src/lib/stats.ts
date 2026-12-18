/**
 * Statistiques calculées par spatgg (packages/stats/data/stats.json, écrit par `pnpm stats:compute`).
 * Lues côté serveur ; les composants client ne reçoivent que ce qu'ils affichent.
 */
import raw from '@spatgg/stats/stats.json';
import type { Comp, StatsFile } from '@spatgg/stats';
import { encodeTeamCode, TEAM_CODE_SLOTS } from '@spatgg/game-data/team-code';
import { championById, game, itemById, traitById, tr, type Champion } from './game';

export const stats = raw as unknown as StatsFile;

/**
 * Pages de stats publiques depuis le 12 décembre 2026 (décision du porteur du projet, cahier des charges,
 * « Décisions validées »). SPATGG_STATS=off les remplace par « Bientôt » sans toucher au code.
 */
export const statsVisible = process.env.SPATGG_STATS !== 'off';

export { RELIABLE } from './reliability';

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
    .map((i) => ({ id: i.id, src: i.icon, name: tr(i.name, locale) }));
}

/** Date de la dernière partie de l'échantillon, dans la langue de la page. */
export function statsDate(locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(new Date(stats.meta.to));
}

/** Condition de déblocage d'un champion (premier texte des conditions), par identifiant. */
export const unlockById = new Map(game.unlocks.map((u) => [u.champion, u]));


/** Ordre d'affichage des unités d'une compo : coût, puis identifiant. */
const byCost = (a: Pick<Champion, 'cost' | 'id'>, b: Pick<Champion, 'cost' | 'id'>) => a.cost - b.cost || a.id.localeCompare(b.id);

/** Une compo prête pour CompCard : plateau type trié par coût, objets des porteurs, 3 étoiles si fréquent. */
export function compCardProps(comp: Comp, locale: string) {
  const carry = comp.carry ? championById.get(comp.carry) : undefined;
  const units = comp.board
    .map((id) => ({ champion: championById.get(id), unit: comp.units.find((u) => u.id === id) }))
    .filter((u) => u.champion != null)
    .sort((a, b) => byCost(a.champion!, b.champion!))
    .map(({ champion, unit }) => ({
      id: champion!.id,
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
      return { id: x.id, src: trait.icon, name: tr(trait.name, locale), units: x.units, style: x.style };
    })
    .filter((x) => x.src);
  return {
    href: `/meta/${compSlug(comp)}`,
    name: compName(comp, locale),
    traits,
    carryName: carry ? tr(carry.name, locale) : null,
    tier: comp.tier,
    average: comp.avg,
    margin: comp.margin,
    codeMissing: missingCodeNames(comp, locale),
    top4: comp.top4,
    win: comp.win,
    play: comp.pick,
    games: comp.n,
    art: carry?.art ?? carry?.splash ?? game.champions[0].splash,
    splashSrc: carry?.splash ?? game.champions[0].splash,
    units,
  };
}

/**
 * Code d'équipe du jeu pour une compo : ses champions distincts, dans l'ordre affiché (coût, puis identifiant).
 * null si l'un d'eux n'a pas de code connu ou s'il y en a plus de 10 : jamais de code partiel.
 */
export function compTeamCode(comp: Pick<Comp, 'board'>): string | null {
  const ids = [...new Set(comp.board)];
  const champions = ids.flatMap((id) => {
    const champion = championById.get(id);
    return champion?.plannerCode != null ? [{ ...champion, code: champion.plannerCode }] : [];
  });
  if (ids.length === 0 || ids.length > TEAM_CODE_SLOTS || champions.length !== ids.length) return null;
  return encodeTeamCode(champions.sort(byCost).map((c) => c.code), game.meta.setCoreName);
}

/**
 * Noms des champions du plateau dont le code du jeu n'est pas connu, une fois chacun, dans l'ordre affiché
 * (coût, puis identifiant) : c'est la raison donnée quand le bouton de copie est éteint. Un champion absent des
 * données du jeu n'a pas de nom à donner ; il est ignoré ici (le bouton garde alors son explication générale).
 */
export function missingCodeNames(comp: Pick<Comp, 'board'>, locale: string): string[] {
  return [...new Set(comp.board)]
    .flatMap((id) => {
      const champion = championById.get(id);
      return champion && champion.plannerCode == null ? [champion] : [];
    })
    .sort(byCost)
    .map((champion) => tr(champion.name, locale));
}

/** Valeurs du libellé de style (« Reroll niveau 6, puis niveau 9 ») ; règle : docs/tft/expertise-tft.md, 9.8. */
export const styleValues = (comp: Pick<Comp, 'level' | 'rerollLevel'>) => ({
  level: comp.level,
  reroll: comp.rerollLevel ?? comp.level,
});
