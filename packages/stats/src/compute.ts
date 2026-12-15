/** Calcul de toutes les stats à partir des parties collectées. Fonction pure : pas de fichier, pas de réseau. */
import type { GameData } from '@spatgg/game-data';
import { Acc, AccMap, round, shrunk, tiersByRank } from './aggregate';
import { indexGame, keepMatch, toBoard } from './board';
import { clusterBoards, playStyleOf } from './comps';
import type { Agg, Board, Comp, CompUnit, EmblemSet, RawMatch, StatsFile, TraitStats, UnitStats, ItemStats } from './types';

export type Thresholds = StatsFile['meta']['thresholds'];
/**
 * tierPick : part des plateaux en dessous de laquelle une compo n'a pas de tier (0,5 %). Sur un petit
 * échantillon, une compo rare se résume souvent aux parties où le plateau final a tout réussi (5 unités
 * 3 étoiles, niveau 9) : sa place moyenne mesure la chance du plateau, pas la force de la compo.
 */
export const DEFAULT_THRESHOLDS: Thresholds = {
  comp: 30,
  unitItem: 10,
  build: 8,
  emblemSet: 5,
  shrink: 30,
  variant: 8,
  tierPick: 0.005,
};

export type MatchInput = { match: RawMatch; seed?: string };

const top = <T extends { n: number }>(list: T[], count: number) =>
  list.sort((a, b) => b.n - a.n || 0).slice(0, count);

/** Nombre d'unités du trait donné par un emblème sur ce plateau (0 si le trait n'est pas actif). */
function traitUnits(b: Board, trait: string | null): number {
  return trait ? (b.traits.find((t) => t.id === trait)?.units ?? 0) : 0;
}

function count<K>(map: Map<K, Map<number, number>>, key: K, value: number) {
  const m = map.get(key) ?? new Map<number, number>();
  m.set(value, (m.get(value) ?? 0) + 1);
  map.set(key, m);
}

/** Valeur la plus fréquente (la plus haute en cas d'égalité), 0 si aucune. */
function mostCommon(map: Map<number, number> | undefined): number {
  return [...(map ?? new Map<number, number>()).entries()].sort((x, y) => y[1] - x[1] || y[0] - x[0])[0]?.[0] ?? 0;
}

/** Sous-ensembles non vides d'une liste triée, jusqu'à `max` éléments. */
export function subsets<T>(list: T[], max: number): T[][] {
  const out: T[][] = [];
  const walk = (start: number, current: T[]) => {
    for (let i = start; i < list.length; i++) {
      const next = [...current, list[i]];
      out.push(next);
      if (next.length < max) walk(i + 1, next);
    }
  };
  walk(0, []);
  return out;
}

export function computeStats(
  inputs: MatchInput[],
  game: GameData,
  options: { region: string; rank: string; thresholds?: Partial<Thresholds>; now?: Date },
): StatsFile {
  const th = { ...DEFAULT_THRESHOLDS, ...options.thresholds };
  const gi = indexGame(game);
  const kept = inputs.filter((i) => keepMatch(i.match, gi.set));
  const boards: Board[] = kept.flatMap((i) => i.match.info.participants.map((p) => toBoard(p, gi)));
  const total = boards.length;
  const seeds: Record<string, number> = {};
  for (const i of kept) seeds[i.seed ?? 'unknown'] = (seeds[i.seed ?? 'unknown'] ?? 0) + 1;
  const dates = kept.map((i) => i.match.info.game_datetime).sort((a, b) => a - b);

  // Champions, objets, traits : chaque élément compte une fois par plateau.
  const units = new AccMap<string>();
  const unitStar = new AccMap<string>();
  const unitItem = new AccMap<string>();
  const items = new AccMap<string>();
  const itemHolder = new AccMap<string>();
  const traits = new AccMap<string>();
  const traitStyle = new Map<string, number>();
  for (const b of boards) {
    const bestStar = new Map<string, number>();
    const seenUnitItem = new Set<string>();
    const seenItem = new Set<string>();
    const seenHolder = new Set<string>();
    for (const u of b.units) {
      bestStar.set(u.id, Math.max(bestStar.get(u.id) ?? 0, u.star));
      for (const item of u.items) {
        seenUnitItem.add(`${u.id}|${item}`);
        seenItem.add(item);
        seenHolder.add(`${item}|${u.id}`);
      }
    }
    for (const [id, star] of bestStar) {
      units.add(id, b.placement);
      unitStar.add(`${id}|${Math.min(star, 3)}`, b.placement);
    }
    for (const k of seenUnitItem) unitItem.add(k, b.placement);
    for (const k of seenItem) items.add(k, b.placement);
    for (const k of seenHolder) itemHolder.add(k, b.placement);
    for (const t of b.traits) {
      const key = `${t.id}|${t.units}`;
      traits.add(key, b.placement);
      traitStyle.set(key, t.style);
    }
  }

  const unitStats: UnitStats[] = units.entries().map(([id, acc]) => {
    const star = (s: string) => {
      const a = unitStar.get(`${id}|${s}`);
      return a ? a.result(total) : null;
    };
    const its = unitItem
      .entries()
      .filter(([k, a]) => k.startsWith(`${id}|`) && a.n >= th.unitItem)
      .map(([k, a]) => ({ id: k.slice(id.length + 1), ...a.result(total) }));
    return { id, cost: gi.cost.get(id) ?? 0, ...acc.result(total), byStar: { '1': star('1'), '2': star('2'), '3': star('3') }, items: top(its, 12) };
  });

  const itemStats: ItemStats[] = items.entries().map(([id, acc]) => {
    const holders = itemHolder
      .entries()
      .filter(([k, a]) => k.startsWith(`${id}|`) && a.n >= th.unitItem)
      .map(([k, a]) => ({ id: k.slice(id.length + 1), ...a.result(total) }));
    return { id, ...acc.result(total), holders: top(holders, 10) };
  });

  const traitMap = new Map<string, TraitStats>();
  for (const [key, acc] of traits.entries()) {
    const [id, count] = key.split('|');
    const entry = traitMap.get(id) ?? { id, tiers: [] };
    entry.tiers.push({ units: Number(count), style: traitStyle.get(key) ?? 0, ...acc.result(total) });
    traitMap.set(id, entry);
  }
  for (const t of traitMap.values()) t.tiers.sort((a, b) => a.units - b.units);

  // Compos.
  const assigned = clusterBoards(boards, th.comp);
  const groups = new Map<string, Board[]>();
  assigned.forEach((sig, i) => {
    if (!sig) return;
    const list = groups.get(sig) ?? [];
    list.push(boards[i]);
    groups.set(sig, list);
  });

  const emblemSetAcc = new Map<
    string,
    Map<string, { acc: Acc; holders: Map<string, Map<string, number>>; levels: Map<string, Map<number, number>> }>
  >();
  const comps: Comp[] = [];
  for (const [sig, list] of groups) {
    const [carryId, traitId] = sig.split('|');
    const carry = carryId === '-' ? null : carryId;
    const trait = traitId === '-' ? null : traitId;
    const acc = new Acc();
    const placements = Array<number>(8).fill(0);
    let levels = 0;
    let unitsOnBoard = 0;
    const cu = new AccMap<string>();
    const cuThree = new Map<string, number>();
    const cuCarry = new Map<string, number>();
    const cuItem = new AccMap<string>();
    const cuBuild = new AccMap<string>();
    const ct = new AccMap<string>();
    const ctStyle = new Map<string, number>();
    const ce = new AccMap<string>();
    const ceHolder = new Map<string, Map<string, number>>();
    const ceLevel = new Map<string, Map<number, number>>();
    for (const b of list) {
      acc.add(b.placement);
      placements[b.placement - 1]++;
      levels += b.level;
      unitsOnBoard += b.units.length;
      const seen = new Set<string>();
      for (const u of b.units) {
        if (seen.has(u.id)) continue;
        seen.add(u.id);
        cu.add(u.id, b.placement);
        if (u.star >= 3) cuThree.set(u.id, (cuThree.get(u.id) ?? 0) + 1);
        const completed = u.items.filter((it) => ['standard', 'radiant', 'artifact'].includes(gi.kind.get(it) ?? ''));
        for (const it of new Set(completed)) cuItem.add(`${u.id}|${it}`, b.placement);
        if (completed.length >= 2) cuCarry.set(u.id, (cuCarry.get(u.id) ?? 0) + 1);
        if (completed.length === 3) cuBuild.add(`${u.id}|${[...completed].sort().join('+')}`, b.placement);
      }
      for (const t of b.traits) {
        const key = `${t.id}|${t.units}`;
        ct.add(key, b.placement);
        ctStyle.set(key, t.style);
      }
      const emblemItems = [...new Set(b.emblems.map((e) => e.item))].sort();
      // Un même emblème porté par deux unités compte pour un plateau : n reste un nombre de plateaux.
      for (const item of emblemItems) {
        const e = b.emblems.find((x) => x.item === item)!;
        ce.add(item, b.placement);
        const h = ceHolder.get(item) ?? new Map<string, number>();
        h.set(e.holder, (h.get(e.holder) ?? 0) + 1);
        ceHolder.set(item, h);
        count(ceLevel, item, traitUnits(b, e.trait));
      }
      for (const set of subsets(emblemItems, 4)) {
        const key = set.join('+');
        const byComp = emblemSetAcc.get(key) ?? new Map();
        const entry = byComp.get(sig) ?? { acc: new Acc(), holders: new Map(), levels: new Map() };
        entry.acc.add(b.placement);
        for (const item of set) {
          const emblem = b.emblems.find((e) => e.item === item)!;
          const h = entry.holders.get(item) ?? new Map<string, number>();
          h.set(emblem.holder, (h.get(emblem.holder) ?? 0) + 1);
          entry.holders.set(item, h);
          count(entry.levels, item, traitUnits(b, emblem.trait));
        }
        byComp.set(sig, entry);
        emblemSetAcc.set(key, byComp);
      }
    }
    const n = list.length;
    const agg = acc.result(total);
    const compUnits: CompUnit[] = cu
      .entries()
      .map(([id, a]) => {
        const r = a.result(total);
        const its = cuItem
          .entries()
          .filter(([k, x]) => k.startsWith(`${id}|`) && x.n >= th.unitItem)
          .map(([k, x]) => ({ id: k.slice(id.length + 1), ...x.result(total) }));
        const builds = cuBuild
          .entries()
          .filter(([k, x]) => k.startsWith(`${id}|`) && x.n >= th.build)
          .map(([k, x]) => ({ items: k.slice(id.length + 1).split('+'), ...x.result(total) }));
        return {
          id,
          freq: round(r.n / n, 4),
          avg: r.avg,
          threeStar: round((cuThree.get(id) ?? 0) / r.n, 4),
          carry: round((cuCarry.get(id) ?? 0) / n, 4),
          items: top(its, 6),
          builds: top(builds, 3),
        };
      })
      .sort((a, b) => b.freq - a.freq || a.avg - b.avg);
    const boardSize = Math.round(unitsOnBoard / n);
    // Variantes : plateaux de la compo qui ont exactement le même ensemble d'unités habituelles (présentes dans au
    // moins 10 % de ses plateaux ; une unité de passage ne crée pas de variante). Les plus jouées d'abord.
    const usual = new Set(compUnits.filter((u) => u.freq >= 0.1).map((u) => u.id));
    const byBoard = new AccMap<string>();
    for (const b of list) {
      const key = [...new Set(b.units.map((u) => u.id).filter((id) => usual.has(id)))].sort().join('+');
      if (key) byBoard.add(key, b.placement);
    }
    const variantMin = Math.max(th.variant, Math.ceil(n * 0.05));
    const variants = top(
      byBoard
        .entries()
        .filter(([, a]) => a.n >= variantMin)
        .map(([key, a]) => ({ units: key.split('+'), ...a.result(total) })),
      4,
    );
    const info = (u: CompUnit) => ({
      cost: gi.cost.get(u.id) ?? 4,
      threeStar: u.threeStar,
      unlockLevel: gi.unlockLevel.get(u.id) ?? 0,
    });
    const carryUnit = compUnits.find((u) => u.id === carry);
    const others = compUnits.filter((u) => u.id !== carry && u.carry >= 0.3);
    const plan = playStyleOf(carryUnit ? info(carryUnit) : null, others.map(info));
    const avgLevel = round(levels / n, 2);
    const score = shrunk(agg, th.shrink);
    comps.push({
      id: sig,
      carry,
      trait,
      ...agg,
      score,
      tier: null,
      contest: 'low',
      style: plan.style,
      level: plan.level,
      rerollLevel: plan.rerollLevel,
      carries: [...(carryUnit ? [carryUnit.id] : []), ...others.map((u) => u.id)],
      avgLevel,
      placements,
      board: compUnits.slice(0, boardSize).map((u) => u.id),
      units: compUnits.filter((u) => u.freq >= 0.1),
      traits: ct
        .entries()
        .map(([k, a]) => {
          const [id, count] = k.split('|');
          const r = a.result(total);
          return { id, units: Number(count), style: ctStyle.get(k) ?? 0, freq: round(r.n / n, 4), ...r };
        })
        .filter((t) => t.freq >= 0.15)
        .sort((a, b) => b.freq - a.freq),
      emblems: ce
        .entries()
        .filter(([, a]) => a.n >= th.emblemSet)
        .map(([id, a]) => {
          const holders = [...(ceHolder.get(id) ?? new Map()).entries()].sort((x, y) => y[1] - x[1]);
          return { id, holder: holders[0]?.[0] ?? null, traitUnits: mostCommon(ceLevel.get(id)), ...a.result(total) };
        })
        .sort((a, b) => a.avg - b.avg),
      variants,
    });
  }
  comps.sort((a, b) => a.score - b.score || b.n - a.n);
  const ranked = comps.filter((c) => c.n >= Math.max(th.comp, Math.ceil(total * th.tierPick)));
  const tiers = tiersByRank(ranked.map((c) => c.score));
  ranked.forEach((c, i) => (c.tier = tiers[i]));
  // Concurrence : les compos les plus jouées sont les plus disputées dans un lobby (cahier : « indicateur de
  // difficulté et de concurrence »). Tiers de la liste des compos classées, triée par taux de jeu.
  const byPick = [...ranked].sort((a, b) => b.pick - a.pick);
  byPick.forEach((c, i) => (c.contest = i < byPick.length / 3 ? 'high' : i < (byPick.length * 2) / 3 ? 'medium' : 'low'));
  // Les compos classées d'abord (par score), puis les autres (par score aussi).
  comps.sort((a, b) => Number(a.tier === null) - Number(b.tier === null));

  const emblemSets: EmblemSet[] = [];
  for (const [key, byComp] of emblemSetAcc) {
    const list = [...byComp.entries()]
      .filter(([, e]) => e.acc.n >= th.emblemSet)
      .map(([comp, e]) => {
        const holders: Record<string, string> = {};
        for (const [item, h] of e.holders) holders[item] = [...h.entries()].sort((x, y) => y[1] - x[1])[0][0];
        const traitLevels: Record<string, number> = {};
        for (const [item, l] of e.levels) traitLevels[item] = mostCommon(l);
        return { comp, holders, traitUnits: traitLevels, ...e.acc.result(total) };
      })
      .sort((a, b) => shrunk(a, th.shrink) - shrunk(b, th.shrink));
    if (list.length) emblemSets.push({ emblems: key.split('+'), comps: list });
  }
  emblemSets.sort((a, b) => a.emblems.length - b.emblems.length || a.emblems.join().localeCompare(b.emblems.join()));

  return {
    meta: {
      generatedAt: (options.now ?? new Date()).toISOString(),
      set: gi.set,
      queue: 1100,
      region: options.region,
      rank: options.rank,
      games: kept.length,
      boards: total,
      from: dates.length ? new Date(dates[0]).toISOString() : '',
      to: dates.length ? new Date(dates[dates.length - 1]).toISOString() : '',
      seeds,
      thresholds: th,
    },
    units: unitStats.sort((a, b) => a.avg - b.avg),
    items: itemStats.sort((a, b) => a.avg - b.avg),
    traits: [...traitMap.values()].sort((a, b) => a.id.localeCompare(b.id)),
    comps,
    emblemSets,
  };
}
