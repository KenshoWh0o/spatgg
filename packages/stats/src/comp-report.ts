/** Tout ce que le site dit d'une compo, calculé sur l'ensemble de ses plateaux, perdus compris. */
import { Acc, AccMap, margin95, prudentAverage, round, Tally, tierOf } from './aggregate';
import { baseItem, type GameIndex } from './board';
import { playStyleOf } from './style';
import type { Board, BoardUnit, Build, Carrier, Comp, HeldItem, LevelBoard, Lever, PlacedUnit, Star } from './types';

/** Plateaux minimum pour montrer une combinaison d'objets, un effet (avec et sans), une ligne par niveau ou étoile. */
export type Minima = { build: number; lever: number; level: number };
export const MINIMA: Minima = { build: 8, lever: 25, level: 15 };

/** Poids d'un palier de trait selon son style dans l'API (1 bronze, 2 argent, 3 unique, 4 or, 5 prismatique). */
const TRAIT_WEIGHT: Record<number, number> = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
/** Un effet n'est gardé que s'il dépasse sa marge à 99 % : on teste des dizaines d'éléments par compo. */
const SURE = 2.576 / 1.96;
/** Les Gants de voleur occupent les trois places d'objet à eux seuls. */
export const GLOVES = 'DA_ThiefsGloves';

const star = (s: number) => Math.min(s, 3) as Star;
const mean = (list: Board[]) => {
  const acc = new Acc();
  for (const b of list) acc.add(b.placement);
  return acc.mean();
};
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)] ?? 0;
const groupBy = <K>(boards: Board[], key: (b: Board) => K) => {
  const out = new Map<K, Board[]>();
  for (const b of boards) {
    const k = key(b);
    const list = out.get(k);
    if (list) list.push(b);
    else out.set(k, [b]);
  }
  return out;
};

/** Unités d'un plateau, une fois chacune : en double, la mieux équipée puis la plus étoilée. */
export function uniqueUnits(board: Board): Map<string, BoardUnit> {
  const out = new Map<string, BoardUnit>();
  for (const u of board.units) {
    const seen = out.get(u.id);
    if (!seen || u.completed > seen.completed || (u.completed === seen.completed && u.star > seen.star)) out.set(u.id, u);
  }
  return out;
}

export const completedItems = (u: BoardUnit, gi: GameIndex) =>
  u.items.filter((it) => ['standard', 'radiant', 'artifact'].includes(gi.kind.get(it) ?? ''));
/** Vrai si l'unité a ses trois objets terminés (les Gants de voleur valent trois objets). */
export const fullyEquipped = (u: BoardUnit) => u.completed >= 3 || u.items.includes(GLOVES);

/**
 * Écart de place entre des plateaux qui ont un élément et d'autres qui ne l'ont pas, comparés niveau par niveau.
 * Sans cela, tout ce qu'on ajoute en fin de partie paraîtrait fort : on ne l'a que si l'on a survécu.
 */
export function levelGap(withIt: Board[], without: Board[]): { delta: number; margin: number } | null {
  const a = groupBy(withIt, (b) => b.level);
  const b = groupBy(without, (x) => x.level);
  let weight = 0;
  let delta = 0;
  let variance = 0;
  for (const [level, one] of a) {
    const other = b.get(level);
    if (!other) continue;
    const m1 = moments(one);
    const m0 = moments(other);
    weight += one.length;
    delta += one.length * (m1.mean - m0.mean);
    variance += one.length ** 2 * (m1.variance / one.length + m0.variance / other.length);
  }
  return weight ? { delta: delta / weight, margin: (1.96 * Math.sqrt(variance)) / weight } : null;
}
function moments(boards: Board[]) {
  const n = boards.length;
  const m = boards.reduce((sum, b) => sum + b.placement, 0) / n;
  // Un seul plateau ne dit rien de sa dispersion : on prend celle de huit places équiprobables (5,25).
  const variance = n > 1 ? boards.reduce((sum, b) => sum + (b.placement - m) ** 2, 0) / (n - 1) : 5.25;
  return { mean: m, variance };
}

/**
 * Plateau type : parmi les plateaux de taille habituelle, celui dont les unités sont les plus fréquentes. C'est un
 * plateau réellement joué, pas une addition d'unités qui ne vont jamais ensemble.
 */
export function typicalBoard(boards: Board[]): PlacedUnit[] {
  const units = boards.map(uniqueUnits);
  const freq = new Tally<string>();
  const stars = new Tally<string>();
  for (const list of units) {
    for (const u of list.values()) {
      freq.add(u.id);
      stars.add(`${u.id}|${star(u.star)}`);
    }
  }
  const size = median(units.map((u) => u.size));
  const seen = new AccMap<string>();
  units.forEach((u, i) => {
    if (u.size === size) seen.add([...u.keys()].sort().join('+'), boards[i].placement);
  });
  const score = (key: string) => key.split('+').reduce((sum, id) => sum + freq.get(id), 0);
  const best = seen
    .entries()
    .map(([key, acc]) => ({ key, score: score(key), n: acc.n, avg: acc.sum / acc.n }))
    .sort((a, b) => b.score - a.score || b.n - a.n || a.avg - b.avg || (a.key < b.key ? -1 : 1))[0];
  if (!best?.key) return [];
  const usual = (id: string) => ([1, 2, 3] as Star[]).reduce((x, y) => (stars.get(`${id}|${y}`) > stars.get(`${id}|${x}`) ? y : x));
  return best.key.split('+').map((id) => ({ id, star: usual(id) }));
}

/**
 * Objets d'un porteur, sur les plateaux où il a ses trois objets terminés. `builds` : la combinaison la plus jouée
 * d'abord, puis les meilleures.
 */
export function heldItems(held: { unit: BoardUnit; placement: number }[], gi: GameIndex, min: number): Pick<Carrier, 'full' | 'builds' | 'items'> {
  const full = new Acc();
  const trios = new AccMap<string>();
  const single = new AccMap<string>();
  for (const { unit, placement } of held) {
    if (!fullyEquipped(unit)) continue;
    full.add(placement);
    // Un objet radieux est la version forte du même objet : il compte avec sa base.
    const items = unit.items.includes(GLOVES)
      ? [GLOVES]
      : completedItems(unit, gi).map((it) => (gi.kind.get(it) === 'radiant' ? baseItem(it) : it));
    // Un artefact ne se fabrique pas : il a son propre effet, mais ne fait pas une combinaison à viser.
    if (!items.some((it) => gi.kind.get(it) === 'artifact')) trios.add([...items].sort().join('+'), placement);
    for (const id of new Set(items)) single.add(id, placement);
  }
  const all = full.mean();
  // Les combinaisons rares sont tirées vers la moyenne du porteur avant d'être classées.
  const cautious = (b: Build) => (b.avg * b.n + all.avg * 40) / (b.n + 40);
  const builds: Build[] = trios
    .entries()
    .filter(([, acc]) => acc.n >= min)
    .map(([key, acc]) => ({ items: key.split('+'), ...acc.mean(), rate: round(acc.n / all.n, 4) }))
    .sort((a, b) => cautious(a) - cautious(b) || b.n - a.n);
  const standard = builds.reduce<Build | null>((best, b) => (!best || b.n > best.n ? b : best), null);
  const items: HeldItem[] = single
    .entries()
    .filter(([, acc]) => acc.n >= min)
    .map(([id, acc]) => ({ id, ...acc.mean(), rate: round(acc.n / all.n, 4), delta: round(acc.sum / acc.n - full.sum / full.n, 3) }))
    .sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
  return {
    full: all,
    builds: standard ? [standard, ...builds.filter((b) => b !== standard).slice(0, 4)] : [],
    items: items.slice(0, 14),
  };
}

export type CompInput = {
  boards: Board[];
  /** Pour chaque plateau : joueurs sur cette compo dans la même partie, lui compris. */
  players: number[];
  /** Taille de l'échantillon entier. */
  totalBoards: number;
  lobbies: number;
  /** Plateaux de la même compo sur le patch précédent. */
  previous: { boards: Board[]; totalBoards: number } | null;
};

export function compReport(input: CompInput, gi: GameIndex, minima: Partial<Minima> = {}): Omit<Comp, 'id' | 'partner'> {
  const min = { ...MINIMA, ...minima };
  const { boards, totalBoards } = input;
  const n = boards.length;
  const units = boards.map(uniqueUnits);
  const acc = new Acc();
  for (const b of boards) acc.add(b.placement);
  const spread = acc.spread(totalBoards);
  const cost = (id: string) => gi.cost.get(id) ?? 4;

  // Unités : présence, étoiles, objets.
  const freq = new Tally<string>();
  const stars = new Tally<string>();
  const completed = new Tally<string>();
  const offensive = new Tally<string>();
  for (const list of units) {
    for (const u of list.values()) {
      freq.add(u.id);
      stars.add(`${u.id}|${star(u.star)}`);
      completed.add(u.id, u.completed);
      offensive.add(u.id, u.offensive);
    }
  }
  const compUnits = freq
    .sorted()
    .filter(([, count]) => count / n >= 0.05)
    .map(([id, count]) => ({
      id,
      freq: round(count / n, 4),
      stars: ([1, 2, 3] as const).map((s) => round(stars.get(`${id}|${s}`) / count, 3)) as [number, number, number],
      items: round(completed.get(id) / count, 2),
    }));

  // Porteurs d'objets : les carrys (objets offensifs) d'abord, puis les tanks.
  const holders = compUnits
    .filter((u) => u.freq >= 0.5 && completed.get(u.id) / n >= 1.2)
    .map((u) => ({
      id: u.id,
      all: completed.get(u.id) / n,
      offense: offensive.get(u.id) / n,
      role: (offensive.get(u.id) * 2 >= completed.get(u.id) ? 'carry' : 'tank') as Carrier['role'],
    }))
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'carry' ? -1 : 1) || (a.role === 'carry' ? b.offense - a.offense : b.all - a.all))
    .slice(0, 5);
  const carry = holders[0]?.id ?? completed.top() ?? freq.top() ?? '';
  const carriers = holders.map(({ id, role }): Carrier => {
    const held = units.flatMap((list, i) => {
      const unit = list.get(id);
      return unit ? [{ unit, placement: boards[i].placement }] : [];
    });
    const byStar = new AccMap<Star>();
    for (const h of held) byStar.add(star(h.unit.star), h.placement);
    return {
      id,
      role,
      stars: byStar
        .entries()
        .filter(([, a]) => a.n >= min.level)
        .map(([s, a]) => ({ star: s, ...a.mean() }))
        .sort((a, b) => a.star - b.star),
      ...heldItems(held, gi, Math.max(min.build, Math.ceil(held.length * (min.build > 1 ? 0.01 : 0)))),
    };
  });

  // Traits actifs (hors traits propres à un champion).
  const traitTiers = new AccMap<string>();
  const traitStyle = new Map<string, number>();
  const traitWeight = new Tally<string>();
  for (const b of boards) {
    for (const t of b.traits) {
      if (t.unique) continue;
      const key = `${t.id}|${t.units}`;
      traitTiers.add(key, b.placement);
      traitStyle.set(key, t.style);
      traitWeight.add(t.id, TRAIT_WEIGHT[t.style] ?? 1);
    }
  }
  const traits = traitTiers
    .entries()
    .map(([key, a]) => {
      const [id, count] = key.split('|');
      return { id, units: Number(count), style: traitStyle.get(key) ?? 0, freq: round(a.n / n, 4), ...a.mean() };
    })
    .filter((t) => t.freq >= 0.08)
    .sort((a, b) => b.freq - a.freq || (a.id < b.id ? -1 : 1));

  // Niveau final : résultat et plateau type.
  const byLevel = [...groupBy(boards, (b) => b.level)].filter(([, list]) => list.length >= min.level).sort((a, b) => a[0] - b[0]);
  const levelBoards: LevelBoard[] = byLevel.map(([level, list]) => ({ level, ...mean(list), units: typicalBoard(list) }));

  const crowd = new AccMap<Star>();
  input.players.forEach((count, i) => crowd.add(star(count), boards[i].placement));

  // Objets de la compo et composants dépensés.
  const components = new Tally<string>();
  const itemBoards = new Map<string, Set<number>>();
  const itemHolder = new Map<string, Tally<string>>();
  boards.forEach((b, i) => {
    for (const u of b.units) {
      for (const it of u.items) {
        const kind = gi.kind.get(it);
        if (!kind || kind === 'component') continue;
        if (kind === 'standard' || kind === 'radiant') for (const c of gi.recipe.get(it) ?? []) components.add(c);
        if (!itemBoards.has(it)) {
          itemBoards.set(it, new Set());
          itemHolder.set(it, new Tally());
        }
        itemBoards.get(it)!.add(i);
        itemHolder.get(it)!.add(u.id);
      }
    }
  });

  const effect = (kind: Lever['kind'], id: string, holder: string | null, has: (i: number) => boolean): Lever[] => {
    const withIt = boards.filter((_, i) => has(i));
    if (withIt.length < min.lever || n - withIt.length < min.lever) return [];
    const gap = levelGap(withIt, boards.filter((_, i) => !has(i)));
    if (!gap || Math.abs(gap.delta) < gap.margin * SURE) return [];
    return [{ kind, id, holder, n: withIt.length, rate: round(withIt.length / n, 4), delta: round(gap.delta, 3), margin: round(gap.margin, 3) }];
  };
  const order = { emblem: 0, artifact: 1, unit: 2 };
  const levers = [
    ...[...itemBoards].flatMap(([id, at]) => {
      const kind = gi.kind.get(id);
      return kind === 'emblem' || kind === 'artifact' ? effect(kind, id, itemHolder.get(id)!.top(), (i) => at.has(i)) : [];
    }),
    ...compUnits.filter((u) => u.freq <= 0.85).flatMap((u) => effect('unit', u.id, null, (i) => units[i].has(u.id))),
  ].sort((a, b) => a.delta - b.delta || order[a.kind] - order[b.kind] || (a.id < b.id ? -1 : 1));

  const info = (id: string) => ({
    cost: cost(id),
    threeStar: compUnits.find((u) => u.id === id)?.stars[2] ?? 0,
    unlockLevel: gi.unlockLevel.get(id) ?? 0,
  });
  const plan = playStyleOf(carry ? info(carry) : null, carriers.filter((c) => c.id !== carry).map((c) => info(c.id)));
  const prudent = prudentAverage(acc.sum / Math.max(n, 1), n);
  const before = input.previous;

  return {
    carry,
    trait: traitWeight.top(),
    ...spread,
    prudent: round(prudent, 3),
    margin: margin95(spread.places) ?? 0,
    tier: tierOf(prudent),
    perGame: round(n / Math.max(input.lobbies, 1), 3),
    ...plan,
    avgLevel: round(boards.reduce((sum, b) => sum + b.level, 0) / Math.max(n, 1), 2),
    levels: byLevel.map(([level, list]) => ({ level, ...mean(list) })),
    contested: crowd
      .entries()
      .filter(([, a]) => a.n >= min.level)
      .map(([players, a]) => ({ players, ...a.mean() }))
      .sort((a, b) => a.players - b.players),
    units: compUnits,
    carriers,
    traits,
    boards: levelBoards,
    components: components
      .sorted()
      .map(([id, count]) => ({ id, perBoard: round(count / n, 2) }))
      .filter((c) => c.perBoard >= 0.05),
    items: [...itemBoards]
      .map(([id, at]) => ({ id, freq: round(at.size / n, 4), holder: itemHolder.get(id)!.top()! }))
      .filter((i) => i.freq >= 0.02)
      .sort((a, b) => b.freq - a.freq || (a.id < b.id ? -1 : 1)),
    levers,
    previous: before?.boards.length ? { ...mean(before.boards), pick: round(before.boards.length / before.totalBoards, 5) } : null,
  };
}

/** « Kai'Sa » → « kaisa », « R&B » → « r-b ». */
export const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’.]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Adresses des compos, dans l'ordre reçu (la plus jouée d'abord) : carry + trait. Si le nom est déjà pris, on ajoute
 * la première unité de `others` qui le rend unique.
 */
export function slugsFor(
  comps: { carry: string; trait: string | null; others: string[] }[],
  names: { units: Map<string, string>; traits: Map<string, string> },
): { slug: string; partner: string | null }[] {
  const taken = new Set<string>();
  const unit = (id: string) => names.units.get(id) ?? id;
  return comps.map(({ carry, trait, others }) => {
    const build = (partner: string | null) =>
      slugify([unit(carry), partner ? unit(partner) : '', trait ? (names.traits.get(trait) ?? trait) : ''].join(' '));
    const partner = taken.has(build(null)) ? (others.find((id) => id !== carry && !taken.has(build(id))) ?? null) : null;
    let slug = build(partner);
    for (let k = 2; taken.has(slug); k++) slug = `${build(partner)}-${k}`;
    taken.add(slug);
    return { slug, partner };
  });
}
