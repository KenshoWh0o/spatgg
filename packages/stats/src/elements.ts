/** Stats des champions, objets et traits, toutes compos confondues. */
import { Acc, AccMap, round } from './aggregate';
import type { GameIndex } from './board';
import { GLOVES, heldItems, uniqueUnits } from './comp-report';
import type { Board, BoardUnit, InComp, ItemStats, Previous, Star, TraitStats, UnitStats } from './types';

type Sample = { boards: Board[]; comps: (string | null)[] };

/** Places d'objet occupées : les Gants de voleur en prennent trois, les composants seuls ne comptent pas. */
const slots = (u: BoardUnit, gi: GameIndex) =>
  u.items.includes(GLOVES) ? 3 : u.items.filter((it) => gi.kind.has(it) && gi.kind.get(it) !== 'component').length;
const finished = (u: BoardUnit, gi: GameIndex) => new Set(u.items.filter((it) => gi.kind.has(it) && gi.kind.get(it) !== 'component'));

/** Ce que chaque élément faisait sur le patch précédent. */
function previousOf(boards: Board[], gi: GameIndex) {
  const units = new AccMap<string>();
  const items = new AccMap<string>();
  const traits = new AccMap<string>();
  for (const b of boards) {
    for (const id of new Set(b.units.map((u) => u.id))) units.add(id, b.placement);
    for (const id of new Set(b.units.flatMap((u) => [...finished(u, gi)]))) items.add(id, b.placement);
    for (const t of b.traits) traits.add(t.id, b.placement);
  }
  const read = (map: AccMap<string>) => (id: string): Previous | null => {
    const acc = map.get(id);
    return acc ? { ...acc.mean(), pick: round(acc.n / boards.length, 5) } : null;
  };
  return { unit: read(units), item: read(items), trait: read(traits) };
}

export function elementStats(sample: Sample, previous: Board[], gi: GameIndex, min: number) {
  const { boards, comps } = sample;
  const total = boards.length;
  const compSize = new Map<string, number>();
  for (const c of comps) if (c) compSize.set(c, (compSize.get(c) ?? 0) + 1);
  const before = previousOf(previous, gi);

  const units = new AccMap<string>();
  const unitStar = new AccMap<string>();
  const unitComp = new AccMap<string>();
  const held = new Map<string, { unit: BoardUnit; placement: number }[]>();
  const items = new AccMap<string>();
  const itemComp = new AccMap<string>();
  /** Place moyenne d'un porteur selon le nombre d'objets : le point de comparaison de chaque objet. */
  const expected = new AccMap<string>();
  const uses: { item: string; holder: string; group: string; placement: number }[] = [];
  const traits = new AccMap<string>();
  const traitStyle = new Map<string, number>();
  const traitComp = new AccMap<string>();

  boards.forEach((b, i) => {
    const comp = comps[i];
    const seen = new Set<string>();
    for (const u of uniqueUnits(b).values()) {
      units.add(u.id, b.placement);
      unitStar.add(`${u.id}|${Math.min(u.star, 3)}`, b.placement);
      if (comp) unitComp.add(`${u.id}|${comp}`, b.placement);
      const list = held.get(u.id) ?? [];
      list.push({ unit: u, placement: b.placement });
      held.set(u.id, list);
      const group = `${u.id}|${slots(u, gi)}`;
      expected.add(group, b.placement);
      for (const item of finished(u, gi)) {
        seen.add(item);
        uses.push({ item, holder: u.id, group, placement: b.placement });
      }
    }
    for (const item of seen) {
      items.add(item, b.placement);
      if (comp) itemComp.add(`${item}|${comp}`, b.placement);
    }
    for (const t of b.traits) {
      const key = `${t.id}|${t.units}`;
      traits.add(key, b.placement);
      traitStyle.set(key, t.style);
      if (comp) traitComp.add(`${t.id}|${comp}`, b.placement);
    }
  });

  /** Compos où l'élément compte, de la plus fournie à la moins fournie. */
  const inComps = (map: AccMap<string>, minFreq: number) => {
    const out = new Map<string, InComp[]>();
    for (const [key, acc] of map.entries()) {
      const [id, comp] = key.split('|');
      const freq = acc.n / compSize.get(comp)!;
      if (acc.n < min || freq < minFreq) continue;
      out.set(id, [...(out.get(id) ?? []), { id: comp, ...acc.mean(), freq: round(freq, 4) }]);
    }
    for (const list of out.values()) list.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
    return (id: string) => (out.get(id) ?? []).slice(0, 12);
  };
  const unitComps = inComps(unitComp, 0.2);
  const itemComps = inComps(itemComp, 0.05);
  const traitComps = inComps(traitComp, 0.3);

  // Effet propre des objets, en tout et par porteur.
  const effect = new Map<string, { sum: number; n: number }>();
  const byHolder = new Map<string, { sum: number; acc: Acc }>();
  for (const { item, holder, group, placement } of uses) {
    const reference = expected.get(group)!;
    if (reference.n < min) continue;
    const gap = placement - reference.sum / reference.n;
    const e = effect.get(item) ?? { sum: 0, n: 0 };
    e.sum += gap;
    e.n++;
    effect.set(item, e);
    const key = `${item}|${holder}`;
    const h = byHolder.get(key) ?? { sum: 0, acc: new Acc() };
    h.sum += gap;
    h.acc.add(placement);
    byHolder.set(key, h);
  }
  const holders = new Map<string, ItemStats['holders']>();
  for (const [key, { sum, acc }] of byHolder) {
    if (acc.n < min) continue;
    const [item, id] = key.split('|');
    holders.set(item, [...(holders.get(item) ?? []), { id, ...acc.mean(), delta: round(sum / acc.n, 3) }]);
  }

  const byAverage = (a: { avg: number; id: string }, b: { avg: number; id: string }) => a.avg - b.avg || (a.id < b.id ? -1 : 1);
  const unitStats: UnitStats[] = units.entries().map(([id, acc]) => ({
    id,
    cost: gi.cost.get(id) ?? 0,
    ...acc.spread(total),
    byStar: ([1, 2, 3] as Star[]).flatMap((star) => {
      const a = unitStar.get(`${id}|${star}`);
      return a ? [{ star, ...a.mean() }] : [];
    }),
    ...heldItems(held.get(id)!, gi, min),
    comps: unitComps(id),
    previous: before.unit(id),
  }));
  const itemStats: ItemStats[] = items.entries().map(([id, acc]) => {
    const e = effect.get(id);
    return {
      id,
      ...acc.spread(total),
      delta: e && e.n >= min ? round(e.sum / e.n, 3) : null,
      holders: (holders.get(id) ?? []).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1)).slice(0, 12),
      comps: itemComps(id),
      previous: before.item(id),
    };
  });
  const traitStats = new Map<string, TraitStats>();
  for (const [key, acc] of traits.entries()) {
    const [id, count] = key.split('|');
    const entry = traitStats.get(id) ?? { id, tiers: [], comps: traitComps(id), previous: before.trait(id) };
    entry.tiers.push({ units: Number(count), style: traitStyle.get(key) ?? 0, ...acc.spread(total) });
    traitStats.set(id, entry);
  }
  for (const t of traitStats.values()) t.tiers.sort((a, b) => a.units - b.units);

  return {
    units: unitStats.sort(byAverage),
    items: itemStats.sort(byAverage),
    traits: [...traitStats.values()].sort((a, b) => (a.id < b.id ? -1 : 1)),
  };
}
