/** Les compos, réduites à ce que montre une ligne de liste. Construites côté serveur, une fois par langue. */
import type { Tier } from '@spatgg/stats';
import type { UnitView } from '@/components/stage/Portrait';
import { focusPosition } from './art';
import { comps, compNames, compTeamCode, mainBoard, styleKey, type StyleKey } from './comps';
import { championById, tr } from './game';
import { normalizeSearch } from './search';
import { trendOf, type Trend } from './trend';
import { unitView } from './views';

export type CompRowView = {
  id: string;
  lead: string;
  trait: string | null;
  tier: Tier;
  style: StyleKey;
  avg: number;
  places: number[];
  art: string;
  /** Cadrage du visage dans la tranche (object-position). */
  at: string;
  /** Plateau de référence : identifiant et étoiles. */
  units: [id: string, star: number][];
  code: string | null;
  trend: Trend['way'] | null;
  /** Nom, trait et unités, normalisés pour le filtre. */
  keys: string;
};
export type CompRows = { rows: CompRowView[]; units: Record<string, Omit<UnitView, 'id'>> };

/** Format de la tranche d'une ligne (largeur / hauteur) : tokens row-art-width et row-height. */
const ROW_RATIO = 1.9;

export function compRows(locale: string): CompRows {
  const units: CompRows['units'] = {};
  const rows = comps.map((comp): CompRowView => {
    const names = compNames(comp, locale);
    const carry = championById.get(comp.carry)!;
    const at = focusPosition(carry.focus, ROW_RATIO);
    const board = mainBoard(comp)
      .units.map((u) => ({ ...u, champion: championById.get(u.id)! }))
      .sort((a, b) => a.champion.cost - b.champion.cost || a.id.localeCompare(b.id));
    for (const { id } of board) {
      const { name, cost, icon } = unitView(id, locale);
      units[id] ??= { name, cost, icon };
    }
    const known = comp.units.filter((u) => u.freq >= 0.3).map((u) => championById.get(u.id)!);
    return {
      id: comp.id,
      lead: names.lead,
      trait: names.trait,
      tier: comp.tier,
      style: styleKey(comp),
      avg: comp.avg,
      places: comp.places,
      art: carry.artSmall,
      at: `${at.x}% ${at.y}%`,
      units: board.map((u) => [u.id, u.star]),
      code: compTeamCode(comp),
      trend: trendOf(comp)?.way ?? null,
      keys: normalizeSearch([names.full, comp.id.replace(/-/g, ' '), ...known.map((c) => tr(c.name, locale))].join(' ')),
    };
  });
  return { rows, units };
}
