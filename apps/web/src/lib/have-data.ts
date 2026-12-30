/** Ce que l'outil « J'ai quoi ? » emporte dans le navigateur, construit côté serveur, une fois par langue. */
import { PRUDENCE, prudentAverage, type Comp } from '@spatgg/stats';
import { focusPosition } from './art';
import { compNames, comps, stats, styleKey } from './comps';
import { championById, components, game, itemById, otherNames, shortName, traitById, tr, type Item } from './game';
import { add, countAll, EMPTY, TOGETHER, writeHave, type HaveComp, type HaveData, type HaveItem, type SeenSet, type Want } from './have';

/** Places gagnées par un objet présent sur tous les plateaux d'une compo (mesure : voir lib/have.ts). */
const ITEM_GAIN = 0.1;
/** En dessous, un objet courant n'apprend rien sur la compo. */
const MIN_FREQ = 0.1;
/** Format de la tranche d'illustration d'une ligne (largeur / hauteur). */
const SLICE_RATIO = 1.9;

const statOf = new Map(stats.items.map((i) => [i.id, i]));
const round = (x: number, digits = 2) => Number(x.toFixed(digits));

/** Effet habituel d'un emblème seul, toutes compos confondues, et son effet dans chaque compo. */
const alone = new Map(
  stats.emblemSets.flatMap(({ emblems, comps: seen }) => {
    if (emblems.length > 1) return [];
    const n = seen.reduce((sum, c) => sum + c.n, 0);
    const prior = seen.reduce((sum, c) => sum + c.n * (c.delta ?? 0), 0) / n;
    return [[emblems[0], { prior, comps: new Map(seen.map((c) => [c.id, c])) }] as const];
  }),
);
const priorOf = (emblems: string[]) =>
  round(emblems.reduce((sum, id) => sum + (alone.get(id)?.prior ?? 0), 0) * (emblems.length > 1 ? TOGETHER : 1), 3);

/**
 * Couronne, Cape et Bouclier du Tacticien (deux spatules ou poêles) : une unité de plus partout, l'effet ne dépend pas
 * de la compo. Mesuré sur leurs porteurs à nombre d'objets égal, avec la prudence habituelle.
 */
const tacticians = new Map(
  game.items.flatMap((item) => {
    const own = statOf.get(item.id);
    if (!item.recipe?.every((id) => /_(Spatula|FryingPan)$/.test(id)) || !own?.delta) return [];
    return [[item.id, round((-own.n * own.delta) / (own.n + PRUDENCE), 3)] as const];
  }),
);

function wantsOf(comp: Comp): Record<string, Want> {
  const out: Record<string, Want> = {};
  for (const { id, freq, holder } of comp.items) {
    const kind = itemById.get(id)?.kind;
    // Radieux : tombés au hasard, ils suivent leur objet de base.
    if (!kind || kind === 'radiant' || kind === 'component') continue;
    let gain = 0;
    let who = holder;
    if (kind === 'emblem') {
      const known = alone.get(id);
      const seen = known?.comps.get(comp.id);
      if (!known || !seen) continue;
      gain = -(seen.n * (seen.delta ?? known.prior) + PRUDENCE * known.prior) / (seen.n + PRUDENCE);
      who = seen.holders[0];
    } else if (kind === 'standard') {
      if (freq < MIN_FREQ && !tacticians.has(id)) continue;
      gain = ITEM_GAIN * freq;
    } else {
      // Artefacts et objets spéciaux tombent au hasard aussi : on compare à leur présence habituelle.
      gain = ITEM_GAIN * Math.min(1, freq / (2 * (statOf.get(id)?.pick ?? freq)));
    }
    out[id] = [round(freq), who, round(Math.max(0, gain), 3)];
  }
  // Un porteur pour chaque objet du Tacticien, même quand on ne l'a presque jamais vu dans la compo : un tank.
  const tank = comp.carriers.find((c) => c.role === 'tank')?.id ?? comp.carry;
  for (const id of tacticians.keys()) out[id] ??= [0, tank, 0];
  return out;
}

const traitsWithEmblem = new Set(game.items.flatMap((i) => (i.kind === 'emblem' && i.trait ? [i.trait] : [])));

/** Palier habituel de chaque trait à emblème : le plus fréquent, si le trait est actif dans la moitié des plateaux. */
function usualOf(comp: Comp): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of traitsWithEmblem) {
    const seen = comp.traits.filter((t) => t.id === id).sort((a, b) => b.freq - a.freq);
    if (seen.reduce((sum, t) => sum + t.freq, 0) < 0.5) continue;
    out[id] = traitById.get(id)!.tiers.filter((t) => t.minUnits <= seen[0].units).at(-1)?.minUnits ?? 0;
  }
  return out;
}

const baseOf = (id: string) => id.replace(/_?Radiant$/, '');
/**
 * Ordre des touches : les objets courants suivent leurs composants (attaque d'abord, défense ensuite), les radieux
 * suivent leur objet de base, le reste va par ordre alphabétique.
 */
function byRow(locale: string) {
  const place = new Map(components.map((c, i) => [c.id, i]));
  const row = (item: Item) => {
    if (item.kind === 'component') return place.get(item.id)!;
    const recipe = item.kind === 'emblem' ? null : (item.kind === 'radiant' ? itemById.get(baseOf(item.id)) : item)?.recipe;
    if (!recipe) return Infinity;
    const [low, high] = recipe.map((id) => place.get(id)!).sort((a, b) => a - b);
    return low * components.length + high;
  };
  return (a: Item, b: Item) => {
    const [x, y] = [row(a), row(b)];
    return x === y ? tr(a.name, locale).localeCompare(tr(b.name, locale), locale) : x - y;
  };
}

const cache = new Map<string, HaveData>();
export function haveData(locale: string): HaveData {
  const known = cache.get(locale);
  if (known) return known;

  const list = comps.map((comp): HaveComp => {
    const { lead, trait } = compNames(comp, locale);
    const carry = championById.get(comp.carry)!;
    const at = focusPosition(carry.focus, SLICE_RATIO);
    return {
      id: comp.id,
      lead,
      trait,
      tier: comp.tier,
      style: styleKey(comp),
      avg: comp.avg,
      prudent: round(prudentAverage(comp.avg, comp.n), 3),
      carry: comp.carry,
      art: carry.artSmall,
      at: `${at.x}% ${at.y}%`,
      items: wantsOf(comp),
      units: Object.fromEntries(comp.units.map((u) => [u.id, round(u.freq)])),
      usual: usualOf(comp),
    };
  });

  // Un objet qu'aucune compo n'utilise n'a rien à répondre : il n'est pas proposé.
  const answered = new Set(list.flatMap((c) => Object.keys(c.items)));
  const items = Object.fromEntries(
    [...game.items].sort(byRow(locale)).flatMap((item): [string, HaveItem][] => {
      const always = item.kind === 'component' || item.kind === 'emblem';
      if (!always && !answered.has(item.kind === 'radiant' ? baseOf(item.id) : item.id)) return [];
      const view: HaveItem = { name: tr(item.name, locale), icon: item.icon, kind: item.kind };
      const others = otherNames(item, locale);
      if (others.length) view.alias = others.join(' ');
      if (item.kind === 'component') view.short = shortName(item, locale);
      if (item.recipe) view.recipe = item.recipe;
      if (item.trait) view.trait = item.trait;
      if (item.kind === 'radiant') view.base = baseOf(item.id);
      if (tacticians.has(item.id)) view.gain = tacticians.get(item.id);
      return [[item.id, view]];
    }),
  );
  const data: HaveData = {
    items,
    units: Object.fromEntries(
      [...game.champions]
        .sort((a, b) => a.cost - b.cost || tr(a.name, locale).localeCompare(tr(b.name, locale), locale))
        .map((c) => [c.id, { name: tr(c.name, locale), icon: c.icon, cost: c.cost }]),
    ),
    traits: Object.fromEntries(
      [...traitsWithEmblem].map((id) => {
        const { name, icon, countsStars } = traitById.get(id)!;
        return [id, { name: tr(name, locale), icon, ...(countsStars && { stars: true as const }) }];
      }),
    ),
    comps: list,
    sets: Object.fromEntries(
      stats.emblemSets.map(({ emblems, comps: seen }) => {
        const prior = priorOf(emblems);
        const one = (c: (typeof seen)[number]): SeenSet => [c.n, round(c.avg), round(c.delta ?? prior), c.holders, c.tiers];
        return [emblems.join('+'), { prior, comps: Object.fromEntries(seen.map((c) => [c.id, one(c)])) }];
      }),
    ),
  };
  cache.set(locale, data);
  return data;
}

/** L'outil ouvert avec cette chose déjà en main ; null si elle n'y est pas proposée. */
export function haveLink(id: string, locale: string): { href: string; name: string } | null {
  const data = haveData(locale);
  const have = add(EMPTY, id, data);
  return countAll(have) ? { href: `/have?${writeHave(have)}`, name: (data.items[id] ?? data.units[id]).name } : null;
}
