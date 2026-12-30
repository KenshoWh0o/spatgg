/**
 * « J'ai quoi ? » : ce que le joueur a en main, et les compos où ça sert. Fonctions pures : l'outil les appelle dans
 * le navigateur à chaque appui ; les données viennent de lib/have-data.ts.
 *
 * Classement : la place moyenne prudente de la compo, moins les places que rapporte ce qu'on a déjà.
 * - Objet que la compo joue : 0,1 place s'il est sur tous ses plateaux, moins s'il y est plus rare. Mesuré sur nos
 *   parties du 19.2 : un carry à trois objets habituels finit 0,3 place devant le même carry à trois objets inhabituels.
 * - Emblème : son effet mesuré dans la compo à niveau de joueur égal, ramené vers son effet habituel quand il y a peu
 *   de parties (120 plateaux fictifs, la même prudence que pour les compos).
 * - Champion choisi que la compo ne joue pas : 0,35 place de retard. C'est notre pondération, pas une mesure : selon nos
 *   calculs, une copie d'avance vaut de 0,03 place (carry à 2 PO visé en 3 étoiles) à 0,7 (carry à 4 PO).
 */
import type { Tier } from '@spatgg/stats';
import type { StyleKey } from './comps';
import { normalizeSearch } from './search';

export type HaveKind = 'component' | 'standard' | 'radiant' | 'artifact' | 'emblem' | 'other';
export type HaveItem = {
  name: string;
  /** Composants : le nom que disent les joueurs, « Larme » ou « BF ». */
  short?: string;
  /** Nom anglais, quand la page est dans une autre langue : beaucoup de joueurs disent « tear » ou « bow ». */
  alias?: string;
  icon: string;
  kind: HaveKind;
  recipe?: [string, string];
  /** Emblème : le trait qu'il donne. */
  trait?: string;
  /** Objet radieux : l'objet de base, dont il est la version forte. */
  base?: string;
  /** Objets du Tacticien : une unité de plus, dans toutes les compos ; places gagnées. */
  gain?: number;
};
/** Objet d'une compo : part des plateaux qui l'ont, porteur habituel, places qu'il rapporte. */
export type Want = [freq: number, holder: string, gain: number];
export type HaveComp = {
  id: string;
  lead: string;
  trait: string | null;
  tier: Tier;
  style: StyleKey;
  avg: number;
  prudent: number;
  carry: string;
  art: string;
  /** Cadrage du visage dans la tranche (object-position). */
  at: string;
  items: Record<string, Want>;
  /** Part des plateaux où chaque champion est joué. */
  units: Record<string, number>;
  /** Palier que chaque trait à emblème atteint d'habitude ; absent s'il n'est pas actif dans la moitié des parties. */
  usual: Record<string, number>;
};
/**
 * Combinaison d'emblèmes vue dans une compo : plateaux, place moyenne, effet à niveau égal, puis, dans l'ordre des
 * emblèmes, leurs porteurs et le palier que leur trait atteint.
 */
export type SeenSet = [n: number, avg: number, delta: number, holders: string[], tiers: number[]];
export type HaveData = {
  items: Record<string, HaveItem>;
  units: Record<string, { name: string; icon: string; cost: number }>;
  /** Traits qui ont un emblème. `stars` : le trait compte des étoiles, pas des champions. */
  traits: Record<string, { name: string; icon: string; stars?: true }>;
  /** De la meilleure à la moins bonne. */
  comps: HaveComp[];
  /** Clé : identifiants triés, séparés par « + ». `prior` : effet habituel, toutes compos confondues. */
  sets: Record<string, { prior: number; comps: Record<string, SeenSet> }>;
};

/** Ce qu'on a en main. Composants et emblèmes peuvent se répéter. */
export type Have = { components: string[]; items: string[]; emblems: string[]; units: string[] };
export type HaveList = keyof Have;
export const EMPTY: Have = { components: [], items: [], emblems: [], units: [] };
export const LIMITS: Record<HaveList, number> = { components: 10, items: 8, emblems: 4, units: 9 };
export const countAll = (have: Have) => Object.values(have).reduce((sum, list) => sum + list.length, 0);

/** Effet d'un petit échantillon ramené vers l'effet habituel : poids de l'habituel, en plateaux. */
const PRUDENCE = 120;
/** Des emblèmes ensemble font moins que la somme de chacun : 0,56 fois à deux, 0,62 à trois, sur 4 600 plateaux. */
export const TOGETHER = 0.6;
const NOT_PLAYED = 0.35;
/** Un champion est « joué » par la compo à partir de cette part de ses plateaux. */
const PLAYED = 0.3;
/** Une compo veut un objet quand au moins un de ses plateaux sur quatre l'a. */
export const WANTED = 0.25;
/** Emblème : places gagnées à partir desquelles la compo le veut. */
const WORTH = 0.1;
const SLOTS = 3;

/* ---------- Adresse ---------- */

const PARAMS: [key: string, list: HaveList][] = [
  ['c', 'components'],
  ['e', 'emblems'],
  ['i', 'items'],
  ['u', 'units'],
];
const shorten = (id: string) => id.replace(/^DA_(Component_)?/, '');

/** Dans quelle liste va cet identifiant ; null s'il n'existe pas. */
export function listOf(id: string, data: Pick<HaveData, 'items' | 'units'>): HaveList | null {
  const kind = data.items[id]?.kind;
  if (kind === 'component') return 'components';
  if (kind === 'emblem') return 'emblems';
  if (kind) return 'items';
  return data.units[id] ? 'units' : null;
}

/** Objets finis et champions : on l'a ou on ne l'a pas. */
const single = (list: HaveList) => list === 'items' || list === 'units';

export function readHave(params: Pick<URLSearchParams, 'get'>, data: HaveData): Have {
  const full = new Map([...Object.keys(data.items), ...Object.keys(data.units)].map((id) => [`${listOf(id, data)}:${shorten(id)}`, id]));
  let have = EMPTY;
  for (const [key, list] of PARAMS) {
    for (const text of (params.get(key) ?? '').split(',')) {
      const id = full.get(`${list}:${text}`);
      if (id) have = add(have, id, data);
    }
  }
  return have;
}

export const writeHave = (have: Have): string =>
  PARAMS.filter(([, list]) => have[list].length)
    .map(([key, list]) => `${key}=${have[list].map(shorten).join(',')}`)
    .join('&');

export function add(have: Have, id: string, data: Pick<HaveData, 'items' | 'units'>): Have {
  const list = listOf(id, data);
  if (!list || have[list].length >= LIMITS[list] || (single(list) && have[list].includes(id))) return have;
  return { ...have, [list]: [...have[list], id] };
}
/** Retire un exemplaire. */
export function remove(have: Have, id: string): Have {
  const out = { ...have };
  for (const list of Object.keys(out) as HaveList[]) out[list] = without(out[list], id);
  return out;
}
function without(list: string[], id: string): string[] {
  const at = list.indexOf(id);
  return at < 0 ? list : list.filter((_, i) => i !== at);
}

/** On vient de fabriquer cet objet : ses deux composants partent s'ils étaient en main, l'objet fini reste. */
export function make(have: Have, id: string, data: Pick<HaveData, 'items' | 'units'>): Have {
  const recipe = data.items[id]?.recipe;
  const rest = recipe && enough(countOf(have.components), recipe) ? recipe.reduce(remove, have) : have;
  return add(rest, id, data);
}

/** À nom aussi proche, dans quel ordre on propose. */
const FIRST = ['component', 'emblem', 'standard', 'unit', 'artifact', 'other', 'radiant'];

/** Ce que le joueur a commencé à taper : identifiants, du plus probable au moins probable. */
export function findThings(query: string, data: Pick<HaveData, 'items' | 'units'>, limit = 12): string[] {
  const text = normalizeSearch(query);
  if (!text) return [];
  const words = text.split(' ');
  const things = [
    ...Object.entries(data.items).map(([id, { name, alias, kind }]) => ({ id, kind: kind as string, names: [name, alias ?? ''] })),
    ...Object.entries(data.units).map(([id, { name }]) => ({ id, kind: 'unit', names: [name] })),
  ];
  return things
    .flatMap(({ id, kind, names }) => {
      const [name, alias] = names.map(normalizeSearch);
      const all = `${name} ${alias ?? ''}`;
      if (!words.every((word) => all.includes(word))) return [];
      const starts = name.startsWith(text) || Boolean(alias?.startsWith(text));
      const inside = all.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(words[0]));
      return [{ id, rank: starts ? 0 : inside ? 1 : 2, kind: FIRST.indexOf(kind), size: name.length }];
    })
    .sort((a, b) => a.rank - b.rank || a.kind - b.kind || a.size - b.size || (a.id < b.id ? -1 : 1))
    .slice(0, limit)
    .map((x) => x.id);
}

/* ---------- Fabriquer ---------- */

type Counts = Map<string, number>;
function countOf(list: string[]): Counts {
  const out: Counts = new Map();
  for (const id of list) out.set(id, (out.get(id) ?? 0) + 1);
  return out;
}
const plus = (counts: Counts, id: string, by: number) => counts.set(id, (counts.get(id) ?? 0) + by);
const enough = (have: Counts, [a, b]: [string, string]) => (a === b ? (have.get(a) ?? 0) >= 2 : Boolean(have.get(a)) && Boolean(have.get(b)));

/** Tous les objets qu'on peut faire avec ces composants. */
export function craftable(components: string[], data: Pick<HaveData, 'items'>): string[] {
  const have = countOf(components);
  return Object.entries(data.items).flatMap(([id, item]) => (item.recipe && enough(have, item.recipe) ? [id] : []));
}

/** La compo veut-elle cet objet ? C'est la même règle pour les lampes et pour les lignes. */
function wants(comp: HaveComp, id: string, data: Pick<HaveData, 'items'>): boolean {
  const { kind, gain, base } = data.items[id];
  const want = comp.items[base ?? id];
  if (gain) return true;
  return Boolean(want) && (kind === 'emblem' ? want[2] >= WORTH : want[0] >= WANTED);
}

export type Placed = { item: string; holder: string; freq: number };
export type Crafted = {
  /** Objets à fabriquer maintenant, et leur porteur. */
  builds: Placed[];
  /** Composant qui attend sa moitié. */
  waiting: (Placed & { component: string; missing: string })[];
  /** Composants sans usage dans cette compo. */
  idle: string[];
  gain: number;
};

/**
 * Meilleur usage des composants dans une compo : chaque objet une fois, trois objets par porteur. `owned` : objets déjà
 * faits ; `worn` : combien chaque porteur en porte.
 */
export function craft(
  components: string[],
  comp: HaveComp,
  data: Pick<HaveData, 'items'>,
  { owned = [], worn = new Map() }: { owned?: string[]; worn?: Counts } = {},
): Crafted {
  const have = countOf(components);
  const load: Counts = new Map(worn);
  const done = new Set(owned.map((id) => data.items[id].base ?? id));
  const free = (holder: string) => (load.get(holder) ?? 0) < SLOTS;
  const useful = Object.entries(data.items)
    .flatMap(([item, { recipe, kind, gain }]) => {
      if (!recipe || done.has(item) || !wants(comp, item, data)) return [];
      const [freq, holder, own] = comp.items[item] ?? [0, comp.carry, 0];
      return [{ item, recipe, holder, freq, gain: gain ?? own, kind: gain ? 'tactician' : kind }];
    })
    .sort((a, b) => b.gain - a.gain || b.freq - a.freq || (a.item < b.item ? -1 : 1));
  const possible = useful.filter((w) => enough(have, w.recipe));

  type Pick = (typeof useful)[number];
  const take = (want: Pick, by: 1 | -1) => {
    for (const id of want.recipe) plus(have, id, -by);
    plus(load, want.holder, by);
  };
  let best: { gain: number; picks: Pick[] } = { gain: 0, picks: [] };
  const picks: Pick[] = [];
  const walk = (from: number, left: number, gain: number) => {
    if (gain > best.gain + 1e-9) best = { gain, picks: [...picks] };
    for (let i = from; i < possible.length && left > 0; i++) {
      const want = possible[i];
      // Triés du plus utile au moins utile : inutile de continuer si le reste ne peut plus dépasser le meilleur.
      if (gain + left * want.gain <= best.gain + 1e-9) return;
      if (!free(want.holder) || !enough(have, want.recipe)) continue;
      take(want, 1);
      picks.push(want);
      walk(i + 1, left - 1, gain + want.gain);
      picks.pop();
      take(want, -1);
    }
  };
  walk(0, Math.floor(components.length / 2), 0);
  for (const pick of best.picks) take(pick, 1);

  const taken = new Set(best.picks.map((p) => p.item));
  const waiting: Crafted['waiting'] = [];
  const idle: string[] = [];
  for (const component of components) {
    if (!have.get(component)) continue;
    plus(have, component, -1);
    // Un composant courant n'attend pas une spatule ; une spatule, elle, attend l'emblème le plus utile.
    const common = Object.values(data.items).some((i) => i.kind === 'standard' && !i.gain && i.recipe?.includes(component));
    const next = useful.find((w) => w.recipe.includes(component) && !taken.has(w.item) && free(w.holder) && w.kind === (common ? 'standard' : 'emblem'));
    if (!next) {
      idle.push(component);
      continue;
    }
    taken.add(next.item);
    plus(load, next.holder, 1);
    const { item, holder, freq, recipe } = next;
    waiting.push({ component, missing: recipe[0] === component ? recipe[1] : recipe[0], item, holder, freq });
  }
  return { builds: best.picks.map(({ item, holder, freq }) => ({ item, holder, freq })), waiting, idle, gain: best.gain };
}

/* ---------- Emblèmes ---------- */

export type EmblemEffect = {
  /** exact : ces emblèmes ont été vus ensemble dans cette compo ; parts : l'effet est estimé morceau par morceau. */
  basis: 'exact' | 'parts';
  n: number | null;
  avg: number | null;
  delta: number | null;
  /** Places gagnées, prudence comprise. */
  gain: number;
  /** Où va chaque emblème, et le palier que son trait atteint le plus souvent (0 : il reste inactif). */
  placed: { emblem: string; holder: string; reached: number }[];
  parts: { emblems: string[]; n: number; avg: number; delta: number }[];
  /** Emblèmes jamais vus (ou presque) dans cette compo, ou pas en double. */
  unseen: string[];
};

/** Sous-ensembles d'une liste triée. */
function groups(list: string[]): string[][] {
  const out: string[][] = [[]];
  for (const id of list) for (const group of [...out]) out.push([...group, id]);
  return out.slice(1);
}

export function emblemEffect(emblems: string[], comp: string, data: Pick<HaveData, 'sets'>): EmblemEffect | null {
  let left = [...emblems].sort();
  const out: EmblemEffect = { basis: 'parts', n: null, avg: null, delta: null, gain: 0, placed: [], parts: [], unseen: [] };
  while (left.length) {
    // La plus grande combinaison vue ; à taille égale, la plus jouée.
    const seen = groups(left)
      .flatMap((group) => {
        const set = data.sets[group.join('+')];
        return set?.comps[comp] ? [{ group, prior: set.prior, one: set.comps[comp] }] : [];
      })
      .sort((a, b) => b.group.length - a.group.length || b.one[0] - a.one[0])[0];
    if (!seen) break;
    const [n, avg, delta, holders, tiers] = seen.one;
    out.gain -= (n * delta + PRUDENCE * seen.prior) / (n + PRUDENCE);
    out.parts.push({ emblems: seen.group, n, avg, delta });
    seen.group.forEach((emblem, i) => out.placed.push({ emblem, holder: holders[i], reached: tiers[i] }));
    if (seen.group.length === emblems.length) Object.assign(out, { basis: 'exact', n, avg, delta });
    for (const id of seen.group) left = without(left, id);
    // Un deuxième exemplaire jamais vu en double : on ne sait ni où il irait ni ce qu'il ferait.
    out.unseen.push(...left.filter((id) => seen.group.includes(id)));
    left = left.filter((id) => !seen.group.includes(id));
  }
  out.unseen.push(...left);
  if (out.parts.length > 1) out.gain *= TOGETHER;
  return out.parts.length ? out : null;
}

/* ---------- Compos ---------- */

export type Fit = {
  comp: HaveComp;
  made: Crafted;
  /** Objets finis qu'on a déjà, et leur porteur. */
  items: Placed[];
  emblem: EmblemEffect | null;
  units: { id: string; freq: number }[];
  /** Objets, emblèmes et champions que la compo n'utilise pas. */
  unused: string[];
  /** Parmi les choses qu'on a, combien servent tout de suite. */
  used: number;
  total: number;
  score: number;
};

function fit(have: Have, comp: HaveComp, data: HaveData): Fit {
  const effect = have.emblems.length ? emblemEffect(have.emblems, comp.id, data) : null;
  const load = countOf((effect?.placed ?? []).map((p) => p.holder));
  const unused = effect ? [...effect.unseen] : [...have.emblems];

  let gain = effect?.gain ?? 0;
  const items: Placed[] = [];
  const held = have.items
    .map((item) => {
      const { base, gain: always } = data.items[item];
      const want = comp.items[base ?? item] ?? (always ? [0, comp.carry, always] : undefined);
      return { item, want: want && { freq: want[0], holder: want[1], gain: always ?? want[2] } };
    })
    .sort((a, b) => (b.want?.gain ?? 0) - (a.want?.gain ?? 0));
  for (const { item, want } of held) {
    if (!want || (load.get(want.holder) ?? 0) >= SLOTS) {
      unused.push(item);
      continue;
    }
    plus(load, want.holder, 1);
    items.push({ item, holder: want.holder, freq: want.freq });
    gain += want.gain;
  }

  const made = craft(have.components, comp, data, { owned: [...have.items, ...have.emblems], worn: load });
  const units = have.units.flatMap((id) => ((comp.units[id] ?? 0) >= PLAYED ? [{ id, freq: comp.units[id] }] : []));
  const missing = have.units.filter((id) => !units.some((u) => u.id === id));
  return {
    comp,
    made,
    items,
    emblem: effect,
    units,
    unused: [...unused, ...missing],
    used: made.builds.length * 2 + items.length + (effect?.placed.length ?? 0) + units.length,
    total: countAll(have),
    score: comp.prudent - gain - made.gain + NOT_PLAYED * missing.length,
  };
}

/** result : la place qu'on peut espérer ; usage : le plus de choses qui servent tout de suite. */
export type Order = 'result' | 'usage';

/**
 * Toutes les compos, classées. `others` : celles qui n'utilisent aucun des objets, emblèmes ou champions choisis (les
 * composants vont à peu près partout : ils classent, ils n'écartent personne).
 */
export function fitComps(have: Have, data: HaveData, order: Order = 'result'): { fits: Fit[]; others: Fit[] } {
  const byScore = (a: Fit, b: Fit) => a.score - b.score || a.comp.avg - b.comp.avg;
  const byUse = (a: Fit, b: Fit) => b.used - a.used || b.made.waiting.length - a.made.waiting.length || byScore(a, b);
  const all = data.comps.map((comp) => fit(have, comp, data)).sort(order === 'usage' ? byUse : byScore);
  if (!have.items.length && !have.emblems.length && !have.units.length) return { fits: all, others: [] };
  const uses = (f: Fit) => f.items.length > 0 || f.units.length > 0 || f.emblem !== null;
  return { fits: all.filter(uses), others: all.filter((f) => !uses(f)) };
}

/** have : déjà fini ; build : à fabriquer maintenant ; wait : il manque un composant. */
export type HeldItem = { item: string; state: 'have' | 'build' | 'wait'; missing?: string };

/** Ce qu'on donne à chaque porteur : le carry de la compo d'abord, puis ceux qui reçoivent le plus. */
export function byHolder(one: Fit): { holder: string; items: HeldItem[] }[] {
  const out = new Map<string, HeldItem[]>();
  const give = (holder: string, item: HeldItem) => out.set(holder, [...(out.get(holder) ?? []), item]);
  for (const p of one.emblem?.placed ?? []) give(p.holder, { item: p.emblem, state: 'have' });
  for (const p of one.items) give(p.holder, { item: p.item, state: 'have' });
  for (const p of one.made.builds) give(p.holder, { item: p.item, state: 'build' });
  for (const p of one.made.waiting) give(p.holder, { item: p.item, state: 'wait', missing: p.missing });
  const lead = (holder: string) => (holder === one.comp.carry ? 1 : 0);
  return [...out].map(([holder, items]) => ({ holder, items })).sort((a, b) => lead(b.holder) - lead(a.holder) || b.items.length - a.items.length);
}

/* ---------- Premiers objets ---------- */

/** Un objet et les compos qui le veulent, de la meilleure à la moins bonne. */
export type Slam = { item: string; wanted: string[] };

/**
 * Quoi fabriquer sans fermer de porte : les objets que le plus de bonnes compos veulent. Une compo pèse d'autant plus
 * que sa place moyenne est bonne. Sans composant : tous les objets courants.
 */
export function slams(components: string[], data: Pick<HaveData, 'items' | 'comps'>): Slam[] {
  const ids = components.length
    ? craftable(components, data)
    : Object.keys(data.items).filter((id) => data.items[id].kind === 'standard' && !data.items[id].gain);
  return byDemand(ids, data);
}

function byDemand(ids: string[], data: Pick<HaveData, 'items' | 'comps'>): Slam[] {
  return ids
    .map((item) => {
      const wanted = data.comps.filter((c) => wants(c, item, data));
      return { item, wanted: wanted.map((c) => c.id), weight: wanted.reduce((sum, c) => sum + Math.max(5 - c.prudent, 0.05), 0) };
    })
    .filter((s) => s.wanted.length > 0)
    .sort((a, b) => b.weight - a.weight || (a.item < b.item ? -1 : 1))
    .map(({ item, wanted }) => ({ item, wanted }));
}

/**
 * Quel composant viser au prochain carrousel : les objets à un composant près, avec celui qui manque. Ce qui se
 * fabrique déjà n'y est pas.
 */
export function soon(components: string[], data: Pick<HaveData, 'items' | 'comps'>): (Slam & { missing: string })[] {
  const have = countOf(components);
  const missing = new Map(
    Object.entries(data.items).flatMap(([id, { recipe }]): [string, string][] => {
      if (!recipe || enough(have, recipe)) return [];
      const at = recipe.findIndex((c) => have.get(c));
      return at < 0 ? [] : [[id, recipe[1 - at]]];
    }),
  );
  return byDemand([...missing.keys()], data).map((s) => ({ ...s, missing: missing.get(s.item)! }));
}
