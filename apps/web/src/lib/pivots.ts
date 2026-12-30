/**
 * « Trop de monde dessus, je vais où ? » : compos qui demandent les mêmes composants, donc jouables avec les objets
 * déjà faits. À composants proches, celles qui gardent des unités de la compo passent devant, puis les meilleures.
 */
export type PivotComp = {
  id: string;
  avg: number;
  prudent: number;
  components: { id: string; perBoard: number }[];
  units: { id: string; freq: number }[];
};
export type Pivot = {
  id: string;
  /** Ressemblance des composants demandés (cosinus, 0 à 1). */
  components: number;
  /** Unités jouées dans au moins la moitié des plateaux des deux compos. */
  shared: string[];
};

/** En dessous, les objets faits pour l'une servent mal l'autre. */
export const PIVOT_FLOOR = 0.86;
const CORE = 0.5;

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  const dot = [...a].reduce((sum, [id, v]) => sum + v * (b.get(id) ?? 0), 0);
  const norm = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((sum, v) => sum + v * v, 0));
  return dot / (norm(a) * norm(b) || 1);
}

const needs = (comp: PivotComp) => new Map(comp.components.map((c) => [c.id, c.perBoard]));
const core = (comp: PivotComp) => new Set(comp.units.filter((u) => u.freq >= CORE).map((u) => u.id));

export function pivots(comp: PivotComp, all: PivotComp[], count = 3): Pivot[] {
  const own = needs(comp);
  const units = core(comp);
  return all
    .filter((other) => other.id !== comp.id)
    .map((other) => {
      const shared = [...core(other)].filter((id) => units.has(id));
      const components = cosine(own, needs(other));
      return { id: other.id, components, shared, score: components + 0.06 * shared.length - 0.12 * (other.prudent - 4.5) };
    })
    .filter((p) => p.components >= PIVOT_FLOOR)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, count)
    .map(({ id, components, shared }) => ({ id, components, shared }));
}
