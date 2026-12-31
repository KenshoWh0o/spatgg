/**
 * L'outil Reroll, sans interface et sans données du jeu : la question posée (quel champion, quel niveau, combien
 * d'or…), l'adresse qui la garde, et la réponse — relancer maintenant, ou monter de niveau d'abord.
 */
import { chanceWithGold, computeReroll, goldFor, REROLL_COST, shopsFor, type RerollResult } from './reroll';
import type { CompBrief } from './tools';

export type Goal = 1 | 2 | 3;
export const GOALS = [1, 2, 3] as const satisfies readonly Goal[];
/** Exemplaires d'un champion à 1, 2 ou 3 étoiles. */
export const copiesOf = (goal: Goal): number => 3 ** (goal - 1);

export const LEVELS = [3, 4, 5, 6, 7, 8, 9, 10] as const;
const TOP = LEVELS[LEVELS.length - 1];
export const MAX_GOLD = 400;
/** L'or qu'on a le plus souvent au moment de relancer : les 50 PO qui rapportaient les intérêts. */
const USUAL_GOLD = 50;
/** Départ d'un reroll 3 étoiles : une unité 2 étoiles et deux exemplaires. Le même que sur la fiche d'une compo. */
const USUAL_OWNED = 5;
/** Un achat : 4 PO, 4 XP. */
const XP_BUY = 4;
/** Écart de chances à partir duquel on conseille l'un plutôt que l'autre, et chance sous laquelle on dit d'attendre. */
const CLEAR = 0.02;
const SLIM = 0.1;

export type RollUnit = {
  id: string;
  slug: string;
  name: string;
  cost: number;
  icon: string;
  /** Noms, français et anglais, pour la recherche. */
  keys: string;
  /** À débloquer avant de le voir en boutique. */
  locked: boolean;
  /** Ce que les joueurs en font le plus souvent. */
  goal: Goal;
  /** Adversaires, sur sept, qui en ont un sur leur plateau final, en moyenne. */
  rivals: number;
  /** Ce qu'il partage dans la réserve : exemplaires de chaque champion, et champions de son coût. */
  copies: number;
  champions: number;
  /** Les compos où on le voit le plus, et la place de leurs plateaux où il est. */
  comps: string[];
};

export type RollData = {
  units: RollUnit[];
  /** Ceux que les joueurs finissent le plus souvent en 3 étoiles. */
  popular: string[];
  /** `avg` : la place de la compo, la même que dans Méta. */
  comps: Record<string, CompBrief & { avg: number }>;
  /** Chances (0 à 1) par niveau, puis par coût : odds[6][2] = un 3 PO au niveau 7. */
  odds: number[][];
  /** XP du niveau n au suivant : xp[7] = du 7 au 8. */
  xp: Record<number, number>;
};

export type Ask = {
  unit: string;
  goal: Goal;
  /** Exemplaires en main. */
  owned: number;
  level: number;
  /** XP déjà gagnée vers le niveau suivant, comme l'affiche le jeu. */
  xp: number;
  gold: number;
  /** Exemplaires chez les autres joueurs. */
  others: number;
  /** Autres champions du même coût sortis de la réserve, chez tout le monde. */
  out: number;
};

export const unitOf = (name: string, data: RollData): RollUnit | undefined => data.units.find((u) => u.slug === name || u.id === name);

/** Niveau où l'on relance d'habitude pour un coût : 1 PO au 5, 2 PO au 6, 3 PO au 7, 4 PO au 8, 5 PO et plus au 9. */
export const usualLevel = (cost: number): number => Math.min(cost, 5) + 4;

export const startAsk = (unit: RollUnit, data: RollData): Ask =>
  fitAsk(
    {
      unit: unit.id,
      goal: unit.goal,
      owned: unit.goal === 3 ? USUAL_OWNED : 0,
      level: usualLevel(unit.cost),
      xp: 0,
      gold: USUAL_GOLD,
      others: 0,
      out: 0,
    },
    data,
  );

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/** Chaque réglage ramené dans ce qui existe : la réserve, le niveau, l'XP. */
export function fitAsk(ask: Ask, data: RollData): Ask {
  const unit = unitOf(ask.unit, data)!;
  const level = clamp(ask.level, LEVELS[0], TOP);
  const owned = clamp(ask.owned, 0, copiesOf(ask.goal) - 1);
  return {
    unit: unit.id,
    goal: ask.goal,
    owned,
    level,
    xp: level === TOP ? 0 : clamp(ask.xp, 0, data.xp[level] - 2),
    gold: clamp(ask.gold, 0, MAX_GOLD),
    others: clamp(ask.others, 0, unit.copies - owned),
    out: clamp(ask.out, 0, unit.copies * (unit.champions - 1)),
  };
}

const KEYS = ['goal', 'owned', 'level', 'xp', 'gold', 'others', 'out'] as const satisfies readonly (keyof Ask)[];

export function readAsk(params: Pick<URLSearchParams, 'get'>, data: RollData): Ask {
  const unit = unitOf(params.get('unit') ?? '', data) ?? unitOf(data.popular[0], data)!;
  const ask = { ...startAsk(unit, data) };
  const goal = GOALS.find((g) => String(g) === params.get('goal'));
  if (goal && goal !== ask.goal) Object.assign(ask, { goal, owned: 0 });
  for (const key of KEYS) {
    const text = params.get(key);
    if (key !== 'goal' && text && /^-?\d{1,4}$/.test(text)) ask[key] = Number(text);
  }
  return fitAsk(ask, data);
}

/** Ce que garde l'adresse : le champion, et seulement les réglages qu'on a changés. */
export function writeAsk(ask: Ask, data: RollData): string {
  const unit = unitOf(ask.unit, data)!;
  const plain = readAsk(new URLSearchParams(`unit=${unit.slug}&goal=${ask.goal}`), data);
  const changed = KEYS.filter((key) => (key === 'goal' ? ask.goal !== unit.goal : ask[key] !== plain[key]));
  return [`unit=${unit.slug}`, ...changed.map((key) => `${key}=${ask[key]}`)].join('&');
}

export const neededCopies = (ask: Ask): number => copiesOf(ask.goal) - ask.owned;

export type Plan = {
  level: number;
  /** PO d'XP à payer avant de relancer. */
  xpGold: number;
  /** PO qui restent pour relancer et acheter. */
  left: number;
  /** Relances que cet or permet, en gardant de quoi acheter les exemplaires. */
  shops: number;
  chance: number;
  result: RerollResult;
};

const rollAt = (ask: Ask, level: number, data: RollData): RerollResult => {
  const unit = unitOf(ask.unit, data)!;
  return computeReroll(
    {
      costOdds: data.odds[level - 1][Math.min(unit.cost, 5) - 1],
      copiesPerChampion: unit.copies,
      championsInPool: unit.champions,
      owned: ask.owned,
      takenByOthers: ask.others,
      otherSameCostTaken: ask.out,
      targetCopies: copiesOf(ask.goal),
    },
    MAX_GOLD / REROLL_COST,
  );
};

const priced = (ask: Ask, { level, xpGold, result }: Pick<Plan, 'level' | 'xpGold' | 'result'>, cost: number): Plan => {
  const left = Math.max(0, ask.gold - xpGold);
  const needed = neededCopies(ask);
  return { level, xpGold, left, shops: shopsFor(left, cost, needed), chance: chanceWithGold(result, needed, left, cost), result };
};

/** Relancer au niveau actuel, ou monter d'un ou deux niveaux d'abord, en payant l'XP qui manque. */
export function plansFor(ask: Ask, data: RollData): Plan[] {
  const { cost } = unitOf(ask.unit, data)!;
  let missing = 0;
  return LEVELS.filter((level) => level >= ask.level && level <= ask.level + 2).map((level) => {
    if (level > ask.level) missing += data.xp[level - 1] - (level - 1 === ask.level ? ask.xp : 0);
    const xpGold = Math.ceil(missing / XP_BUY) * XP_BUY;
    return priced(ask, { level, xpGold, result: rollAt(ask, level, data) }, cost);
  });
}

/** PO à avoir, XP comprise, pour atteindre cette chance ; null au-delà de ce que montre l'outil. */
export function goldNeeded(plan: Plan, ask: Ask, chance: number, data: RollData): number | null {
  const gold = goldFor(plan.result, neededCopies(ask), chance, unitOf(ask.unit, data)!.cost);
  return gold === null || gold + plan.xpGold > MAX_GOLD ? null : gold + plan.xpGold;
}

/** Chance avec un autre budget : un point de la courbe. */
export const chanceAt = (plan: Plan, ask: Ask, gold: number, data: RollData): number =>
  chanceWithGold(plan.result, neededCopies(ask), Math.max(0, gold - plan.xpGold), unitOf(ask.unit, data)!.cost);

/** Les choix à montrer : sauter deux niveaux n'y est que si, avec assez d'or, ça vaut mieux que d'en monter un. */
export const usefulPlans = (plans: Plan[], ask: Ask, data: RollData): Plan[] =>
  plans.filter((plan, i) => {
    if (i < 2) return true;
    for (let gold = plan.xpGold; gold <= MAX_GOLD; gold += REROLL_COST)
      if (chanceAt(plan, ask, gold, data) > chanceAt(plans[1], ask, gold, data) + CLEAR) return true;
    return false;
  });

/** Pour chaque exemplaire qui manque, la chance de l'avoir avec cet or. */
export const reach = (ask: Ask, plan: Plan, data: RollData): number[] =>
  Array.from({ length: neededCopies(ask) }, (_, i) => chanceWithGold(plan.result, i + 1, plan.left, unitOf(ask.unit, data)!.cost));

export type Verdict =
  /** Relancer tout de suite est meilleur ; `next` : ce que donnerait le niveau suivant. */
  | { kind: 'now'; plan: Plan; next: Plan | null }
  | { kind: 'up'; plan: Plan; level: number }
  | { kind: 'same'; plan: Plan; level: number }
  /** Personne n'a une chance sur dix ; `half` : l'or qu'il faut pour une chance sur deux. */
  | { kind: 'short'; plan: Plan; half: number | null; level: number }
  /** Pas même de quoi acheter les exemplaires après une relance. */
  | { kind: 'poor'; min: number }
  | { kind: 'pool'; remaining: number; needed: number }
  /** Ce coût ne sort pas à ce niveau ; `level` : le premier où il sort. */
  | { kind: 'level'; level: number };

export function verdict(ask: Ask, data: RollData): Verdict {
  const unit = unitOf(ask.unit, data)!;
  const needed = neededCopies(ask);
  const remaining = unit.copies - ask.owned - ask.others;
  if (remaining < needed) return { kind: 'pool', remaining, needed };
  const plans = plansFor(ask, data);
  if (plans[0].result.status !== 'ok')
    return { kind: 'level', level: LEVELS.find((l) => data.odds[l - 1][Math.min(unit.cost, 5) - 1] > 0)! };
  const min = needed * unit.cost + REROLL_COST;
  if (ask.gold < min) return { kind: 'poor', min };

  const best = plans.reduce((a, b) => (b.chance > a.chance ? b : a));
  if (best.chance < SLIM) {
    const halves = plans.map((plan) => ({ level: plan.level, gold: goldNeeded(plan, ask, 0.5, data) }));
    const cheapest = halves.reduce((a, b) => ((b.gold ?? Infinity) < (a.gold ?? Infinity) ? b : a));
    return { kind: 'short', plan: plans[0], half: cheapest.gold, level: cheapest.level };
  }
  const [now, ...later] = plans;
  const up = later.reduce<Plan | null>((a, b) => (a && a.chance >= b.chance ? a : b), null);
  if (up && up.chance - now.chance >= CLEAR) return { kind: 'up', plan: up, level: up.level };
  if (up && now.chance - up.chance < CLEAR) return { kind: 'same', plan: now, level: up.level };
  return { kind: 'now', plan: now, next: later[0] ?? null };
}

/** L'or à partir duquel monter d'un niveau d'abord devient meilleur ; null si ça n'arrive jamais. */
export function turningPoint(ask: Ask, data: RollData): number | null {
  const [now, next] = plansFor(ask, data);
  if (!next) return null;
  for (let gold = next.xpGold; gold <= MAX_GOLD; gold += REROLL_COST) {
    const stay = chanceAt(now, ask, gold, data);
    // Au-delà de 99 %, l'écart ne veut plus rien dire.
    if (stay > 0.99) return null;
    if (chanceAt(next, ask, gold, data) > stay + 0.005) return gold;
  }
  return null;
}

const AXES = [50, 100, 150, 200, 300, MAX_GOLD];

/** Bout de l'axe de l'or : assez loin pour 90 % de chances au meilleur niveau, et pour l'or choisi. */
export function axisFor(ask: Ask, data: RollData): number {
  const sure = plansFor(ask, data)
    .map((plan) => goldNeeded(plan, ask, 0.9, data) ?? Infinity)
    .reduce((a, b) => Math.min(a, b), Infinity);
  const far = Math.max(ask.gold, sure === Infinity ? 200 : Math.min(sure, 300));
  return AXES.find((top) => top >= far) ?? MAX_GOLD;
}
