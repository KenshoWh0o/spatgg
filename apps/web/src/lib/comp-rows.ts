/** Les compos, réduites à ce que montre une ligne de liste. Construites côté serveur, une fois par langue. */
import type { Tier } from '@spatgg/stats';
import type { ItemView, UnitView } from '@/components/stage/Portrait';
import { listComps } from './comp-list';
import { comps, compNames, compTeamCode, mainBoard, styleKey, type StyleKey } from './comps';
import { championById, tr } from './game';
import { normalizeSearch } from './search';
import { trendOf, type Trend } from './trend';
import { artView, itemView, unitView } from './views';

export type CompRowView = {
  id: string;
  lead: string;
  trait: string | null;
  tier: Tier;
  style: StyleKey;
  avg: number;
  top4: number;
  win: number;
  /** Part des joueurs qui finissent sur cette compo. */
  pick: number;
  places: number[];
  /** Le carry : son identifiant, son coût, ses deux visages (bande sur ordinateur, hexagone au téléphone) et son illustration. */
  carry: string;
  cost: number;
  strip: string;
  hex: string;
  art: string;
  /** Plateau de référence : identifiant et étoiles. */
  units: [id: string, star: number][];
  /** Les objets du carry : le trio le plus joué, sinon les trois objets les plus portés. */
  items: ItemView['id'][];
  code: string | null;
  trend: Trend['way'] | null;
  /** Place moyenne au patch précédent, quand l'écart dépasse la marge d'erreur. */
  before: number | null;
  /** Nom, trait et unités, normalisés pour la recherche. */
  keys: string;
};
export type CompRows = {
  rows: CompRowView[];
  units: Record<string, Omit<UnitView, 'id'>>;
  items: Record<string, Omit<ItemView, 'id'>>;
};

export function compRows(locale: string): CompRows {
  const units: CompRows['units'] = {};
  const items: CompRows['items'] = {};
  const rows = comps.map((comp): CompRowView => {
    const names = compNames(comp, locale);
    const carry = championById.get(comp.carry)!;
    const board = mainBoard(comp)
      .units.map((u) => ({ ...u, champion: championById.get(u.id)! }))
      .sort((a, b) => a.champion.cost - b.champion.cost || a.id.localeCompare(b.id));
    for (const id of [comp.carry, ...board.map((u) => u.id)]) {
      const { name, cost, icon } = unitView(id, locale);
      units[id] ??= { name, cost, icon };
    }
    const held = comp.carriers[0];
    const worn = held.builds[0]?.items ?? held.items.slice(0, 3).map((item) => item.id);
    for (const id of worn) {
      const { name, icon } = itemView(id, locale);
      items[id] ??= { name, icon };
    }
    const known = comp.units.filter((u) => u.freq >= 0.3).map((u) => championById.get(u.id)!);
    const trend = trendOf(comp)?.way ?? null;
    return {
      id: comp.id,
      lead: names.lead,
      trait: names.trait,
      tier: comp.tier,
      style: styleKey(comp),
      avg: comp.avg,
      top4: comp.top4,
      win: comp.win,
      pick: comp.pick,
      places: comp.places,
      carry: comp.carry,
      cost: carry.cost,
      strip: carry.strip,
      hex: carry.hex,
      art: artView(comp.carry).art,
      units: board.map((u) => [u.id, u.star]),
      items: worn,
      code: compTeamCode(comp),
      trend,
      before: trend === 'up' || trend === 'down' ? comp.previous!.avg : null,
      keys: normalizeSearch([names.full, comp.id.replace(/-/g, ' '), ...known.map((c) => tr(c.name, locale))].join(' ')),
    };
  });
  return { rows, units, items };
}

const only = <T>(all: Record<string, T>, ids: Iterable<string>): Record<string, T> => Object.fromEntries([...new Set(ids)].map((id) => [id, all[id]]));

/** Les premières compos de Méta, telles que Méta les range, avec les unités et les objets de ces lignes seulement. */
export function bestRows(locale: string, count: number): CompRows {
  const all = compRows(locale);
  const rows = listComps(all.rows, { filter: 'all', sort: 'avg' }).list.slice(0, count);
  return {
    rows,
    units: only(all.units, rows.flatMap((row) => row.units.map(([id]) => id))),
    items: only(all.items, rows.flatMap((row) => row.items)),
  };
}
