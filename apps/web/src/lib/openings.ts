/**
 * « Début de partie », sans interface et sans données du jeu : le rang des trois augments. Le jeu tire une série
 * entière (Or, Argent, Or…), donc le premier augment renseigne déjà sur les suivants.
 */
import type { IconName } from '@/components/icons/Icon';
import type { UnitView } from '@/components/stage/Portrait';
import type { TraitView } from '@/components/stage/TraitMark';
import type { Tier } from '@spatgg/stats';

export type AugmentTier = 'silver' | 'gold' | 'prismatic';
/** Du plus rare au plus courant : c'est aussi l'ordre d'affichage, de haut en bas. */
export const AUGMENT_TIERS = ['prismatic', 'gold', 'silver'] as const satisfies readonly AugmentTier[];
/** Manches où l'on choisit un augment. */
export const ROUNDS = ['2-1', '3-2', '4-2'] as const;

export type Series = { tiers: AugmentTier[]; weight: number };
/** Le rang de chaque augment, s'il est connu : vu en jeu, ou imposé par la rencontre. */
export type Seen = (AugmentTier | null)[];
export const NOTHING: Seen = [null, null, null];

export type FamilyKey = 'augments' | 'items' | 'economy' | 'champions' | 'other';
/** Où aller avec cette rencontre ; `filter` : le filtre à régler sur la page d'arrivée (lib/remember). */
export type NextStep = { key: 'recipes' | 'bestItems' | 'radiant' | 'hand' | 'reroll' | 'rerollComps' | 'fives' | 'library'; href: string; filter?: [name: string, value: string] };
/** Sans champion hôte, un signe dit ce que la rencontre donne. */
export type Sign = { cost: number } | { icon: IconName } | { image: string } | { rank: AugmentTier };
export type Encounter = {
  id: string;
  name: string;
  text: string;
  host: UnitView | null;
  sign: Sign | null;
  chance: number;
  forced: Seen | null;
  next: NextStep | null;
};
export type TextPart = { text: string; tip?: string; href?: string };
export type Unlockable = UnitView & {
  href: string;
  traits: TraitView[];
  parts: TextPart[];
  /** Niveau minimum pour le débloquer, 0 s'il n'y en a pas. */
  level: number;
  /** Part des plateaux finaux où il est, et leur place moyenne. */
  pick: number;
  avg: number | null;
  comps: { id: string; lead: string; trait: string | null; tier: Tier }[];
  keys: string;
};
export type OpeningsData = {
  families: { key: FamilyKey; chance: number; encounters: Encounter[] }[];
  series: Series[];
  counts: Record<AugmentTier, number>;
  cheaper: { from: number; to: number; normal: number; cheap: number };
  unlocks: { cost: number; units: Unlockable[] }[];
};

/** Les séries une fois la rencontre appliquée : elle remplace les rangs qu'elle cite, le reste du tirage ne bouge pas. */
export function forcedSeries(series: Series[], forced: Seen | null): Series[] {
  if (!forced) return series;
  const merged = new Map<string, Series>();
  for (const { tiers, weight } of series) {
    const after = tiers.map((tier, i) => forced[i] ?? tier);
    const known = merged.get(after.join());
    if (known) known.weight += weight;
    else merged.set(after.join(), { tiers: after, weight });
  }
  return [...merged.values()];
}

const matching = (series: Series[], seen: Seen) => series.filter(({ tiers }) => seen.every((tier, i) => tier === null || tier === tiers[i]));
const weigh = (series: Series[]) => series.reduce((sum, s) => sum + s.weight, 0);

/** Chance de chaque rang, augment par augment, sachant ceux qu'on a vus. */
export function tierOdds(series: Series[], seen: Seen): Record<AugmentTier, number>[] {
  const left = matching(series, seen);
  const all = weigh(left);
  return ROUNDS.map((_, i) => {
    const share = (tier: AugmentTier) => weigh(left.filter((s) => s.tiers[i] === tier)) / all;
    return { silver: share('silver'), gold: share('gold'), prismatic: share('prismatic') };
  });
}

/** Séries encore possibles, de la plus à la moins probable. */
export function seriesLeft(series: Series[], seen: Seen): { tiers: AugmentTier[]; chance: number }[] {
  const left = matching(series, seen);
  const all = weigh(left);
  return left.map(({ tiers, weight }) => ({ tiers, chance: weight / all })).sort((a, b) => b.chance - a.chance);
}

/** Chance qu'au moins un augment pas encore vu soit prismatique. */
export function prismaticAhead(series: Series[], seen: Seen): number {
  const left = matching(series, seen);
  return weigh(left.filter(({ tiers }) => tiers.some((tier, i) => seen[i] === null && tier === 'prismatic'))) / weigh(left);
}

/** Garde ce qui reste possible, du premier au dernier augment. */
export function fitSeen(series: Series[], seen: Seen): Seen {
  const kept = [...NOTHING];
  seen.forEach((tier, i) => {
    kept[i] = tier;
    if (!matching(series, kept).length) kept[i] = null;
  });
  return kept;
}

export type Opening = { encounter: string | null; seen: Seen };
const LETTERS: Record<string, AugmentTier> = { s: 'silver', g: 'gold', p: 'prismatic' };

/** Une rencontre dans une adresse : son identifiant du jeu, sans le numéro du set. */
export const encounterKey = (id: string) => id.replace(/^DA_\d+_/, '');
export const encounterHref = (id: string) => `/tools/openings?r=${encounterKey(id)}`;

export const encounterOf = (id: string | null, data: OpeningsData): Encounter | null =>
  data.families.flatMap((f) => f.encounters).find((e) => e.id === id) ?? null;

export function readOpening(params: Pick<URLSearchParams, 'get'>, data: OpeningsData): Opening {
  const encounter = encounterOf(params.get('r'), data);
  const letters = params.get('a') ?? '';
  const seen = /^[sgp-]{1,3}$/.test(letters) ? ROUNDS.map((_, i) => LETTERS[letters[i]] ?? null) : NOTHING;
  return { encounter: encounter?.id ?? null, seen: fitSeen(forcedSeries(data.series, encounter?.forced ?? null), seen) };
}

export function writeOpening({ encounter, seen }: Opening): string {
  const letters = seen.map((tier) => tier?.[0] ?? '-').join('').replace(/-+$/, '');
  return [encounter ? `r=${encounter}` : '', letters ? `a=${letters}` : ''].filter(Boolean).join('&');
}
